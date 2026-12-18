// server/server.js
import dotenv from "dotenv";
import { app } from "./app.js";
import { logger } from "./middleware/logger.js";
import { getServiceClient } from "./config/db.js";
import { closeRateLimitStore } from "./config/rateLimit.js";
import { getRuntimeReadiness, setDatabaseReadiness } from "./config/runtimeReadiness.js";
import { startOrderEmailWorker } from "./utils/orderEmailOutbox.js";
import { startStripeRecoveryWorker } from "./controllers/paymentController.js";

dotenv.config({ path: "./config/config.env" });

const ENV = process.env.NODE_ENV || "development";
const configuredPort = process.env.PORT || (ENV === "production" ? "10000" : "5000");
const PORT = Number(configuredPort);
if (!Number.isSafeInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

const shouldListen =
  process.env.NODE_ENV !== "test" && process.env.VITEST !== "true";

const REQUIRED_SCHEMA = [
  ["order_email_outbox", "id"],
  ["stripe_checkout_attempts", "order_id"],
  ["orders", "payment_expires_at"],
];
const TRANSIENT_DATABASE_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
  "FETCH_ERROR",
]);
const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const isTransientDatabaseError = (error) => {
  const status = Number(error?.status);
  if (Number.isFinite(status) && status >= 500) return true;
  if (Number.isFinite(status) && status > 0) return false;
  if (error?.code) return TRANSIENT_DATABASE_CODES.has(String(error.code).toUpperCase());
  return true;
};

const describeDatabaseError = (error) => ({
  code: error?.code ? String(error.code).slice(0, 40) : undefined,
  status: Number.isFinite(Number(error?.status)) ? Number(error.status) : undefined,
  message: String(error?.message || error || "Unknown database error").slice(0, 180),
});

async function checkRequiredSchema() {
  const database = getServiceClient();
  const checks = await Promise.all(REQUIRED_SCHEMA.map(async ([table, column]) => {
    try {
      const { error } = await database
        .from(table)
        .select(column)
        .limit(0)
        .abortSignal(AbortSignal.timeout(5000));
      return { table, column, error };
    } catch (error) {
      return { table, column, error };
    }
  }));
  const failures = checks.filter((check) => check.error);
  if (failures.length) {
    const failure = new Error(
      `Supabase startup schema check failed for ${failures.map(({ table, column }) => `${table}.${column}`).join(", ")}`
    );
    failure.failures = failures.map(({ table, column, error }) => ({
      table,
      column,
      ...describeDatabaseError(error),
      retryable: isTransientDatabaseError(error),
    }));
    failure.retryable = failure.failures.every(({ retryable }) => retryable);
    throw failure;
  }
}

let server;
let shuttingDown = false;
let workersStarted = false;
const stopWorkers = [];

if (shouldListen) {
  // Bind before remote dependency checks. Render can see the listener promptly,
  // while /health/ready keeps the instance out of rotation until Supabase works.
  server = app.listen(PORT, "0.0.0.0", () => {
    server.keepAliveTimeout = 65_000;
    server.headersTimeout = 66_000;
    logger.info("HTTP listener bound", {
      host: "0.0.0.0",
      port: PORT,
      environment: ENV,
      nodeVersion: process.version,
      pid: process.pid,
    });
    void monitorDatabaseReadiness();
  });

  server.on("error", (error) => {
    logger.error("HTTP listener error", {
      host: "0.0.0.0",
      port: PORT,
      code: error.code,
      message: error.message,
      stack: error.stack,
    });
    void shutdown(1);
  });

  async function monitorDatabaseReadiness() {
    let consecutiveFailures = 0;
    let lastFailureSignature = "";
    let lastFailureLoggedAt = 0;

    while (!shuttingDown) {
      try {
        await checkRequiredSchema();
        const wasReady = getRuntimeReadiness().ready;
        setDatabaseReadiness({ ready: true });
        consecutiveFailures = 0;
        lastFailureSignature = "";

        if (!workersStarted) {
          stopWorkers.push(startOrderEmailWorker(), startStripeRecoveryWorker());
          workersStarted = true;
          logger.info("Background recovery workers started");
        } else if (!wasReady) {
          logger.info("Supabase readiness restored");
        }

        await sleep(30_000);
      } catch (error) {
        consecutiveFailures += 1;
        const retryable = error.retryable !== false;
        const retryInMs = retryable
          ? Math.min(1000 * (2 ** Math.min(consecutiveFailures - 1, 5)), 30_000)
          : 30_000;
        const failures = error.failures || [];
        const errorCode = failures.map(({ code }) => code).filter(Boolean).join(",") || null;
        const signature = JSON.stringify(failures);
        setDatabaseReadiness({ ready: false, errorCode });

        const now = Date.now();
        if (signature !== lastFailureSignature || now - lastFailureLoggedAt >= 60_000) {
          logger.error("Supabase readiness check failed; API remains bound but not ready", {
            retryable,
            attempt: consecutiveFailures,
            retryInMs,
            failures,
            stack: error.stack,
          });
          lastFailureSignature = signature;
          lastFailureLoggedAt = now;
        }

        await sleep(retryInMs);
      }
    }
  }

  const shutdown = async (code = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    setDatabaseReadiness({ ready: false, errorCode: "shutting_down" });

    const deadline = setTimeout(() => {
      logger.error("Graceful shutdown deadline exceeded", { port: PORT });
      server.closeAllConnections?.();
      process.exit(1);
    }, 25_000);
    deadline.unref();

    const closed = server.listening
      ? new Promise((resolve) => server.close(() => resolve()))
      : Promise.resolve();
    server.closeIdleConnections?.();

    await Promise.allSettled([
      ...stopWorkers.map((stop) => Promise.resolve().then(stop)),
      Promise.resolve().then(closeRateLimitStore),
      closed,
    ]);
    clearTimeout(deadline);
    logger.info("API and background workers stopped", { code });
    process.exit(code);
  };

  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled promise rejection; shutting down", {
      message: String(reason?.message || reason),
      stack: reason?.stack,
    });
    void shutdown(1);
  });
  process.on("uncaughtException", (error) => {
    logger.error("Uncaught exception; shutting down", {
      message: error.message,
      stack: error.stack,
    });
    void shutdown(1);
  });
  process.on("SIGTERM", () => {
    logger.info("SIGTERM received; draining HTTP requests and workers");
    void shutdown(0);
  });
  process.on("SIGINT", () => {
    logger.info("SIGINT received; draining HTTP requests and workers");
    void shutdown(0);
  });
}

export { app, server };
