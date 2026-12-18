"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, RotateCw } from "lucide-react";
import { isTransientRequestError } from "@/lib/query-result";

type ConnectionState = "reconnecting" | "unavailable" | null;

export function ApiConnectionNotice() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<ConnectionState>(null);

  useEffect(() => {
    const update = () => {
      const failedQueries = queryClient
        .getQueryCache()
        .getAll()
        .filter((query) => query.isActive() && isTransientRequestError(query.state.error));
      const nextState: ConnectionState = failedQueries.length
        ? failedQueries.some((query) => query.state.fetchStatus === "fetching")
          ? "reconnecting"
          : "unavailable"
        : null;
      setState((current) => current === nextState ? current : nextState);
    };

    update();
    return queryClient.getQueryCache().subscribe(update);
  }, [queryClient]);

  if (!state) return null;

  const reconnecting = state === "reconnecting";
  return (
    <div
      role={reconnecting ? "status" : "alert"}
      aria-live="polite"
      className="fixed inset-x-4 bottom-4 z-[100] mx-auto flex w-fit max-w-lg items-center gap-3 rounded-xl border border-amber-400/30 bg-background/95 px-4 py-3 text-sm text-foreground shadow-2xl backdrop-blur"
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
            onClick={() => void queryClient.refetchQueries({
              type: "active",
              predicate: (query) => isTransientRequestError(query.state.error),
            })}
          >
            <RotateCw aria-hidden className="size-3.5" />
            Retry now
          </button>
        </>
      )}
    </div>
  );
}
