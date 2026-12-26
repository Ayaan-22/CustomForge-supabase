"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { OrderService } from "@/services/order-service";
import { Recovery } from "@/components/forge/recovery";
import { RequestError, requireSuccess } from "@/lib/query-result";
import {
  PaymentExperience,
  PaymentAccess,
} from "@/components/forge/payment-experience";

export default function PaymentPage() {
  const orderId = useParams().id as string;
  const query = useQuery({
    queryKey: ["orders", orderId],
    queryFn: () => OrderService.get(orderId).then(requireSuccess),
    refetchInterval: (query) => {
      const saved = query.state.data?.data;
      return saved?.paymentMethod === "stripe" &&
        saved.isPaid === false &&
        ["pending", "processing"].includes(saved.status)
        ? 30_000
        : false;
    },
  });
  const order = query.data?.data;
  if (query.isPaused && !order)
    return <Recovery kind="offline" retry={() => void query.refetch()} />;
  if (query.error instanceof RequestError && query.error.status === 403)
    return <Recovery kind="forbidden" />;
  if (!order || query.isError)
    return (
      <PaymentAccess
        orderId={orderId}
        loading={query.isLoading}
        checking={query.isFetching}
        error={query.error?.message}
        refresh={() => query.refetch()}
      />
    );
  return (
    <PaymentExperience
      key={order.id}
      order={order}
      checking={query.isFetching}
      refresh={() => query.refetch()}
    />
  );
}
