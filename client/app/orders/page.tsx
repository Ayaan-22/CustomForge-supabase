"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { OrderService } from "@/services/order-service";
import { RequestError, requireSuccess } from "@/lib/query-result";
import { AccountOrder } from "@/components/forge/account-order";
import { useAuth } from "@/lib/auth-context";
import { AccountShell, SectionTitle } from "@/components/forge/account-shell";
import { ForgeSelectField } from "@/components/forge/select-field";
import { Button } from "@/components/ui/button";
import { Recovery } from "@/components/forge/recovery";
import { PendingRows } from "@/components/forge/pending";
import {
  AlertCircle,
  Package,
  Search,
  ArrowRight,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";

import {
  filterOrderPage,
  ORDER_STATUS_LABELS,
  type OrderHistoryFilters,
} from "@/lib/order-history";
import type { OrderStatus } from "@/lib/types";

const EMPTY_FILTERS: OrderHistoryFilters = {
  query: "",
  status: "all",
  days: "all",
};

export default function OrdersPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<OrderHistoryFilters>(EMPTY_FILTERS);
  const query = useQuery({
    queryKey: ["orders", "list", page, user?.id],
    queryFn: () => OrderService.list({ page, limit: 20 }).then(requireSuccess),
  });
  const orders = query.data?.data ?? [];
  const total = query.data?.pagination?.total;
  const pages = Math.max(1, Math.ceil((total ?? 0) / 20));
  const visible = filterOrderPage(orders, filters);
  const filtering =
    filters.query.trim() !== "" ||
    filters.status !== "all" ||
    filters.days !== "all";
  function changePage(value: number) {
    setPage(value);
    setFilters(EMPTY_FILTERS);
  }
  if (query.isPaused && !query.data)
    return <Recovery kind="offline" retry={() => void query.refetch()} />;
  if (query.error instanceof RequestError && query.error.status === 403)
    return <Recovery kind="forbidden" />;
  return (
    <AccountShell>
      <SectionTitle title="Orders" />
      <p className="intro">
        Open an order to track it, continue payment or print an invoice.
      </p>
      {query.isLoading ? (
        <PendingRows label="Loading order history" />
      ) : query.isError ? (
        <div className="forge-inline-failure" role="alert">
          <AlertCircle size={32} />
          <h2>Your orders could not be loaded.</h2>
          <p>{query.error.message}</p>
          <Button
            className="state-primary"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
          >
            <RefreshCw size={16} /> Retry orders
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="forge-account-state">
          <Package size={42} />
          <p className="forge-eyebrow">YOUR NEXT UPGRADE STARTS HERE</p>
          <h2>
            {page > 1
              ? "No orders on this page."
              : "Your loadout history is waiting."}
          </h2>
          <p>
            {page > 1
              ? "The order list may have changed. Return to the first page to review your history."
              : "When you place an order, its status, payment options and invoice will be available here."}
          </p>
          {page > 1 ? (
            <Button onClick={() => changePage(1)}>Back to first page</Button>
          ) : (
            <Button asChild>
              <Link href="/products" prefetch={false}>
                Explore the shop <ArrowRight />
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          <section
            className="forge-order-filters"
            aria-labelledby="order-filters-title"
          >
            <div className="forge-order-filter-heading">
              <h2 id="order-filters-title">
                <SlidersHorizontal size={17} /> Find on this page
              </h2>
              {filtering && (
                <button type="button" onClick={() => setFilters(EMPTY_FILTERS)}>
                  Clear filters
                </button>
              )}
            </div>
            <p id="order-filter-scope">
              Search and filters apply only to the {orders.length} orders loaded
              on page {page}. Change page to explore more; filters reset when
              the page changes.
            </p>
            <div className="forge-order-filter-fields">
              <label className="forge-order-search">
                <span>Search order ID or product</span>
                <div>
                  <Search size={17} />
                  <input
                    type="search"
                    value={filters.query}
                    maxLength={120}
                    placeholder="Order ID or product name"
                    aria-describedby="order-filter-scope"
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        query: event.target.value,
                      }))
                    }
                  />
                </div>
              </label>
              <ForgeSelectField
                id="order-status"
                label="Order status"
                value={filters.status}
                describedBy="order-filter-scope"
                onValueChange={(value) =>
                  setFilters((current) => ({
                    ...current,
                    status: value as "all" | OrderStatus,
                  }))
                }
                options={[
                  { value: "all", label: "All statuses" },
                  ...Object.entries(ORDER_STATUS_LABELS).map(
                    ([value, label]) => ({
                      value,
                      label,
                    }),
                  ),
                ]}
              />
              <ForgeSelectField
                id="order-date"
                label="Placed within"
                value={filters.days}
                describedBy="order-filter-scope"
                onValueChange={(value) =>
                  setFilters((current) => ({
                    ...current,
                    days: value as OrderHistoryFilters["days"],
                  }))
                }
                options={[
                  { value: "all", label: "All dates on this page" },
                  { value: "30", label: "Past 30 days" },
                  { value: "90", label: "Past 90 days" },
                  { value: "365", label: "Past year" },
                ]}
              />
            </div>
          </section>
          <p className="forge-order-results" role="status">
            Showing {visible.length} of {orders.length} orders on this page
            {total != null ? ` · ${total} across your history` : ""}.
          </p>
          {!visible.length ? (
            <div className="forge-account-state forge-order-no-results">
              <Search size={32} />
              <h2>No matches on this page.</h2>
              <p>
                Clear these filters or use the page controls below to explore
                another part of your history.
              </p>
              <Button
                variant="outline"
                onClick={() => setFilters(EMPTY_FILTERS)}
              >
                Clear page filters
              </Button>
            </div>
          ) : (
            <div className="forge-order-list">
              {visible.map((order) => (
                <AccountOrder history order={order} key={order.id} />
              ))}
            </div>
          )}
        </>
      )}
      {pages > 1 && (
        <nav className="forge-order-pagination" aria-label="Order pages">
          <Button
            variant="outline"
            disabled={page <= 1 || query.isFetching}
            onClick={() => changePage(page - 1)}
          >
            <ChevronLeft /> Previous
          </Button>
          <span>
            Page {page} of {pages}
          </span>
          <Button
            variant="outline"
            disabled={page >= pages || query.isFetching}
            onClick={() => changePage(page + 1)}
          >
            Next <ChevronRight />
          </Button>
        </nav>
      )}
    </AccountShell>
  );
}
