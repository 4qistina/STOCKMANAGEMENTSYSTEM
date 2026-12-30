"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "@/src/app/components/Navbar";
import Pagination, { paginate } from "@/src/app/components/Pagination";
import { formatCurrency, formatDate, toDateOnly } from "@/src/lib/format";
import { useAuthGuard } from "@/src/lib/useAuthGuard";

interface OrderItem {
  productId: number;
  productModel: string;
  productCode: string;
  productPrice: number;
  categoryName: string | null;
  brandName: string | null;
  quantity: number;
}

interface Order {
  orderID: number;
  orderNumber: string;
  orderDate: string;
  orderStatus: string;
  deliveryId: number | null;
  submittedBy?: string | null;
  items: OrderItem[];
  deliveryDate: string | null;
  deliveredDate: string | null;
  recipientName: string | null;
  deliveryStatus: string | null;
  driverId: number | null;
  driverName: string | null;
  driverPhoneNumb: string | null;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

type Tab = "current" | "history";
type StatusFilter = "" | "Pending" | "Available";

function orderTotal(items: OrderItem[]) {
  return items.reduce((sum, i) => sum + Number(i.productPrice ?? 0) * i.quantity, 0);
}

function orderUnits(items: OrderItem[]) {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

const STATUS_LABELS: Record<string, string> = {
  Pending: "Pending",
  Available: "Approved",
  Approved: "Approved",
};

function normalizeStatus(status: string) {
  const lower = status.trim().toLowerCase();
  if (lower === "pending") return "Pending";
  if (lower === "available" || lower === "approved") return "Available";
  return status;
}

function isDelivered(o: Order) {
  return o.deliveryStatus === "Delivered" || !!o.deliveredDate;
}

function StatusBadge({ status, delivered }: { status: string; delivered?: boolean }) {
  const normalized = normalizeStatus(status);
  const styles: Record<string, string> = {
    Pending: "bg-amber-500/10 text-amber-700",
    Available: "bg-sky-500/10 text-sky-700",
    Delivered: "bg-emerald-500/10 text-emerald-700",
  };
  const dotStyles: Record<string, string> = {
    Pending: "bg-amber-500",
    Available: "bg-sky-500",
    Delivered: "bg-emerald-500",
  };
  const key = delivered ? "Delivered" : normalized;
  const label = delivered ? "Delivered" : STATUS_LABELS[normalized] ?? normalized;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
        styles[key] ?? "bg-slate-500/10 text-slate-600"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[key] ?? "bg-slate-400"}`} />
      {label}
    </span>
  );
}

function OrderProgress({ order, showDelivered }: { order: Order; showDelivered: boolean }) {
  const delivered = isDelivered(order);
  const normalized = normalizeStatus(order.orderStatus);
  const step = delivered ? 3 : normalized === "Available" ? 2 : 1;

  const steps = showDelivered
    ? [
        { label: "Placed", active: step >= 1 },
        { label: "Approved", active: step >= 2 },
        { label: "Delivered", active: step >= 3 },
      ]
    : [
        { label: "Placed", active: step >= 1 },
        { label: "Approved", active: step >= 2 },
      ];

  return (
    <div className="flex items-center gap-2">
      {steps.map((s, idx) => (
        <div key={s.label} className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition ${
                s.active
                  ? delivered
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-900 text-white"
                  : "bg-slate-900/10 text-slate-400"
              }`}
            >
              {s.active ? "✓" : idx + 1}
            </span>
            <span
              className={`text-[11px] font-semibold ${
                s.active ? "text-slate-900" : "text-slate-400"
              }`}
            >
              {s.label}
            </span>
          </div>
          {idx < steps.length - 1 && (
            <span
              className={`h-[1.5px] w-8 sm:w-12 ${
                step > idx + 1
                  ? delivered
                    ? "bg-emerald-500"
                    : "bg-slate-900"
                  : "bg-slate-900/10"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function OrderRow({
  order,
  isHistory,
  onSelect,
}: {
  order: Order;
  isHistory: boolean;
  onSelect: (order: Order) => void;
}) {
  const delivered = isDelivered(order);
  const total = orderTotal(order.items);
  const units = orderUnits(order.items);

  return (
    <article className="border-b border-slate-900/10">
      <button
        type="button"
        onClick={() => onSelect(order)}
        className="group flex w-full flex-col gap-4 py-6 text-left transition hover:bg-white/40 sm:flex-row sm:items-center sm:justify-between sm:px-3"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-mono text-base font-bold tracking-tight text-slate-950 transition group-hover:text-blue-600">
              {order.orderNumber}
            </h2>
            <StatusBadge status={order.orderStatus} delivered={delivered} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {isHistory ? (
              <>
                Delivered on{" "}
                <span className="font-medium text-emerald-700">
                  {formatDate(order.deliveredDate ?? order.orderDate)}
                </span>
              </>
            ) : (
              <>
                Placed on{" "}
                <span className="font-medium text-slate-700">
                  {formatDate(order.orderDate)}
                </span>
              </>
            )}
            <span className="mx-2 text-slate-300">•</span>
            {order.items.length} line{order.items.length === 1 ? "" : "s"} ({units} unit
            {units === 1 ? "" : "s"})
            {order.submittedBy && (
              <>
                <span className="mx-2 text-slate-300">•</span>
                By {order.submittedBy}
              </>
            )}
          </p>
        </div>

        <div className="flex items-center justify-between gap-6 sm:justify-end">
          <div className="text-left sm:text-right">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Order Total
            </p>
            <p className="text-lg font-bold tracking-tight text-slate-950">
              {formatCurrency(total)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-900/10 bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-slate-700 transition group-hover:border-slate-900 group-hover:bg-slate-900 group-hover:text-white">
            View
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="h-3.5 w-3.5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </span>
        </div>
      </button>
    </article>
  );
}

function OrderDetailModal({
  order,
  showDelivery,
  onClose,
}: {
  order: Order;
  showDelivery: boolean;
  onClose: () => void;
}) {
  const delivered = isDelivered(order);
  const total = orderTotal(order.items);
  const units = orderUnits(order.items);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-detail-title"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 sm:px-8">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="order-detail-title"
                className="font-mono text-lg font-bold tracking-tight text-slate-950"
              >
                {order.orderNumber}
              </h2>
              <StatusBadge status={order.orderStatus} delivered={delivered} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {showDelivery ? (
                <>
                  Delivered on{" "}
                  <span className="font-medium text-emerald-700">
                    {formatDate(order.deliveredDate ?? order.orderDate)}
                  </span>
                </>
              ) : (
                <>
                  Placed on{" "}
                  <span className="font-medium text-slate-700">
                    {formatDate(order.orderDate)}
                  </span>
                </>
              )}
              {order.submittedBy && (
                <>
                  <span className="mx-2 text-slate-300">•</span>
                  By {order.submittedBy}
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="h-4 w-4"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto px-6 py-6 sm:px-8">
          {/* Progress Stepper */}
          <div className="mb-6 overflow-x-auto pb-1">
            <OrderProgress order={order} showDelivered={showDelivery} />
          </div>

          {/* Line Items */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[580px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="pb-3 pr-6 font-semibold">Product</th>
                  <th className="w-28 whitespace-nowrap px-4 pb-3 text-right font-semibold">
                    Unit Price
                  </th>
                  <th className="w-16 whitespace-nowrap px-4 pb-3 text-center font-semibold">
                    Qty
                  </th>
                  <th className="w-28 whitespace-nowrap pl-4 pb-3 text-right font-semibold">
                    Subtotal
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items.map((item) => (
                  <tr key={item.productId} className="align-top">
                    <td className="py-4 pr-6">
                      <Link
                        href={`/products/${item.productId}`}
                        className="font-semibold text-slate-900 transition hover:text-blue-600"
                      >
                        {item.productModel}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-400">
                        <span className="font-semibold uppercase text-blue-600">
                          {item.brandName ?? "Generic"}
                        </span>
                        {item.categoryName && (
                          <>
                            <span>•</span>
                            <span className="uppercase">{item.categoryName}</span>
                          </>
                        )}
                        {item.productCode && (
                          <>
                            <span>•</span>
                            <span>{item.productCode}</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right font-mono text-xs text-slate-600">
                      {formatCurrency(item.productPrice)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-center font-mono text-xs font-semibold text-slate-900">
                      {item.quantity}
                    </td>
                    <td className="whitespace-nowrap pl-4 py-4 text-right font-mono text-xs font-bold text-slate-950">
                      {formatCurrency(Number(item.productPrice ?? 0) * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200">
                  <td
                    colSpan={3}
                    className="pr-4 pt-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Total ({units} unit{units === 1 ? "" : "s"})
                  </td>
                  <td className="whitespace-nowrap pl-4 pt-4 text-right font-mono text-base font-bold text-blue-600">
                    {formatCurrency(total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Delivery details (Order History only) */}
          {showDelivery && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                Delivery Details
              </p>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                <div>
                  <dt className="text-[11px] text-slate-400">Order Date</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-800">
                    {formatDate(order.orderDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Delivered Date</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-emerald-700">
                    {formatDate(order.deliveredDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Recipient</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-800">
                    {order.recipientName ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Driver</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-800">
                    {order.driverName ?? "—"}
                    {order.driverPhoneNumb && (
                      <a
                        href={`tel:${order.driverPhoneNumb}`}
                        className="block font-mono text-[11px] font-medium text-blue-600 hover:underline"
                      >
                        {order.driverPhoneNumb}
                      </a>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end border-t border-slate-100 px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-900 px-6 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  const user = useAuthGuard("supervisor");

  const [tab, setTab] = useState<Tab>("current");
  const [allOrders, setAllOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!user?.userId) return;
    if (allOrders !== null) return;

    let cancelled = false;

    async function loadOrders() {
      setLoading(true);
      setError(null);
      try {
        const [activeRes, historyRes] = await Promise.all([
          fetch(`${API_BASE}/api/orders/active/${user!.userId}`),
          fetch(`${API_BASE}/api/orders/history/${user!.userId}`),
        ]);
        if (!activeRes.ok || !historyRes.ok) throw new Error("Failed to load orders");
        const [activeData, historyData]: [Order[], Order[]] = await Promise.all([
          activeRes.json(),
          historyRes.json(),
        ]);
        if (cancelled) return;

        const merged = new Map<number, Order>();
        [...activeData, ...historyData].forEach((o) => merged.set(o.orderID, o));
        setAllOrders(Array.from(merged.values()));
      } catch (err) {
        if (!cancelled) setError("Couldn't load your orders. Please try again.");
        console.error("Failed to fetch orders:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadOrders();
    return () => {
      cancelled = true;
    };
  }, [user, allOrders]);

  const orders = useMemo(() => {
    if (!allOrders) return null;
    return allOrders.filter((o) => (tab === "history" ? isDelivered(o) : !isDelivered(o)));
  }, [allOrders, tab]);

  const filteredOrders = useMemo(() => {
    if (!orders) return orders;
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesQuery =
        !q ||
        o.orderNumber?.toLowerCase().includes(q) ||
        String(o.orderID).includes(q) ||
        o.items.some((i) => i.productModel?.toLowerCase().includes(q));

      const orderDateIso = toDateOnly(
        tab === "history" ? o.deliveredDate ?? o.orderDate : o.orderDate
      );
      const matchesDate = !dateFilter || orderDateIso === dateFilter;
      const matchesStatus = !statusFilter || normalizeStatus(o.orderStatus) === statusFilter;

      return matchesQuery && matchesDate && matchesStatus;
    });
  }, [orders, searchQuery, dateFilter, statusFilter, tab]);

  const hasActiveFilters = !!(searchQuery || dateFilter || statusFilter);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, dateFilter, statusFilter, tab]);

  const pagedOrders = useMemo(
    () => (filteredOrders ? paginate(filteredOrders, page) : filteredOrders),
    [filteredOrders, page]
  );

  function clearFilters() {
    setSearchQuery("");
    setDateFilter("");
    setStatusFilter("");
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f8fb] text-sm text-slate-400">
        Checking access…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_20%_0%,#f4f8fb_0%,#e9f1f7_55%,#dfebf3_100%)] font-sans text-slate-700">
      <Navbar />
      <div className="mx-auto max-w-5xl px-5 pb-20 pt-8 sm:px-10">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6 border-b border-slate-900/10 pb-6">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
              Stock Management System
            </span>
            <h1 className="mt-1 text-4xl font-semibold tracking-tight text-slate-950">
              My Orders
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Click any order to view its progress, line items, and delivery details.
            </p>
          </div>

          <div className="inline-flex rounded-full bg-slate-900/5 p-1">
            <button
              type="button"
              onClick={() => setTab("current")}
              className={`rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
                tab === "current"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              Current Orders
            </button>
            <button
              type="button"
              onClick={() => setTab("history")}
              className={`rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
                tab === "history"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              Order History
            </button>
          </div>
        </div>

        {/* Search & filter bar */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
              />
            </svg>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order number, ID, or product…"
              className="w-full rounded-full border border-slate-900/10 bg-white/70 py-2.5 pl-10 pr-4 text-xs text-slate-800 backdrop-blur-sm transition placeholder:text-slate-400 focus:border-slate-900/30 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-full border border-slate-900/10 bg-white/70 px-4 py-2.5 text-xs text-slate-700 backdrop-blur-sm focus:border-slate-900/30 focus:bg-white focus:outline-none"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="rounded-full border border-slate-900/10 bg-white/70 px-4 py-2.5 text-xs text-slate-700 backdrop-blur-sm focus:border-slate-900/30 focus:bg-white focus:outline-none"
            >
              <option value="">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Available">Approved</option>
            </select>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="rounded-full px-4 py-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/10"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-slate-900/10 border-t border-slate-900/10">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse py-6">
                <div className="h-5 w-48 rounded bg-slate-200/60" />
                <div className="mt-3 h-3 w-72 rounded bg-slate-200/40" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="border-y border-rose-200 py-16 text-center">
            <p className="text-sm font-medium text-rose-600">{error}</p>
          </div>
        ) : !filteredOrders || filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center border-y border-slate-900/10 py-24 text-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.2"
              stroke="currentColor"
              className="mb-4 h-12 w-12 text-slate-300"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H5.25a2.25 2.25 0 0 1-2.25-2.25V6.75A2.25 2.25 0 0 1 5.25 4.5h9.879a1.5 1.5 0 0 1 1.06.44l4.622 4.62a1.5 1.5 0 0 1 .44 1.061V16.5a2.25 2.25 0 0 1-2.25 2.25Z"
              />
            </svg>
            <h3 className="text-xl font-semibold tracking-tight text-slate-900">
              No records available
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {hasActiveFilters
                ? "No orders match your search or filters."
                : tab === "current"
                ? "You have no pending or in-progress orders right now."
                : "You don't have any delivered orders yet."}
            </p>
            {hasActiveFilters ? (
              <button
                onClick={clearFilters}
                className="mt-6 rounded-full bg-slate-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-slate-800"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                href="/products"
                className="mt-6 rounded-full bg-slate-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-slate-800"
              >
                Browse Products
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="border-t border-slate-900/10">
              {pagedOrders!.map((order) => (
                <OrderRow
                  key={order.orderID}
                  order={order}
                  isHistory={tab === "history"}
                  onSelect={setSelectedOrder}
                />
              ))}
            </div>
            <div className="mt-8">
              <Pagination
                page={page}
                totalItems={filteredOrders!.length}
                onChange={setPage}
              />
            </div>
          </>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          showDelivery={tab === "history"}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
}