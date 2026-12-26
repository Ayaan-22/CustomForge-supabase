"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, RotateCw } from "lucide-react";
import { isTransientRequestError } from "@/lib/query-result";

type ConnectionState = "reconnecting" | "unavailable" | null;

export function ApiConnectionNotice() {
  const queryClient = useQueryClient();
  const [offline, setOffline] = useState(false);
  const [state, setState] = useState<ConnectionState>(null);

  useEffect(() => {
    const update = () => {
      const failedQueries = queryClient
        .getQueryCache()
        .getAll()
        .filter(
          (query) =>
            query.isActive() && isTransientRequestError(query.state.error),
        );
      const nextState: ConnectionState = failedQueries.length
        ? failedQueries.some((query) => query.state.fetchStatus === "fetching")
          ? "reconnecting"
          : "unavailable"
        : null;
      setState((current) => (current === nextState ? current : nextState));
    };

    const connection = () => setOffline(!navigator.onLine);
    connection();
    window.addEventListener("offline", connection);
    window.addEventListener("online", connection);
    update();
    const unsubscribe = queryClient.getQueryCache().subscribe(update);
    return () => {
      window.removeEventListener("offline", connection);
      window.removeEventListener("online", connection);
      unsubscribe();
    };
  }, [queryClient]);

  if (offline)
    return (
      <div className="forge-connection" role="status">
        <span>
          You’re offline. Saved information may be out of date. We’ll refresh when you reconnect.
        </span>
      </div>
    );
  if (!state) return null;

  const reconnecting = state === "reconnecting";
  return (
    <div
      role={reconnecting ? "status" : "alert"}
      aria-live="polite"
      className="forge-connection"
    >
      {reconnecting ? (
        <>
          <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin" />
          <span>The store is reconnecting. Retrying your request…</span>
        </>
      ) : (
        <>
          <span>The store is still unavailable after several attempts.</span>
          <button
            type="button"
            className="inline-flex shrink-0 items-center gap-1 font-semibold underline underline-offset-4"
            onClick={() =>
              void queryClient.refetchQueries({
                type: "active",
                predicate: (query) =>
                  isTransientRequestError(query.state.error),
              })
            }
          >
            <RotateCw aria-hidden className="size-3.5" />
            Retry now
          </button>
        </>
      )}
    </div>
  );
}
