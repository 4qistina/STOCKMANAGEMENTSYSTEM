"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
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

interface DeliveryOrder {
  orderID: number;
  orderNumber: string;
  orderDate: string;
  orderStatus: string;
  submittedBy?: string | null;
  deliveryId: number | null;
  deliveryDate: string | null;
  deliveredDate: string | null;
  recipientName: string | null;
  deliveryStatus: string | null;
  driverId: number | null;
  items?: OrderItem[];
}

interface Driver {
  driverId: number;
  driverName: string;
  driverPhoneNumb: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";
const ORDER_HISTORY_HREF = "/warehouse/orders"; // Update this if your warehouse orders route differs
const todayStr = () => new Date().toISOString().slice(0, 10);

function orderTotal(items: OrderItem[] = []) {
  return items.reduce((sum, i) => sum + Number(i.productPrice ?? 0) * i.quantity, 0);
}

function orderUnits(items: OrderItem[] = []) {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

export default function UpdateDeliveryInformationPage() {
  const user = useAuthGuard("warehouse_staff");

  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const [viewing, setViewing] = useState<DeliveryOrder | null>(null);
  const [selected, setSelected] = useState<DeliveryOrder | null>(null);
  const [form, setForm] = useState({
    deliveryDate: "",
    deliveredDate: todayStr(),
    recipientName: "",
    driverId: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successOrderNumber, setSuccessOrderNumber] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    try {
      const [ordersRes, driversRes] = await Promise.all([
        fetch(`${API_BASE}/api/delivery/orders/ready`),
        fetch(`${API_BASE}/api/drivers`),
      ]);
      const ordersData = ordersRes.ok ? await ordersRes.json() : [];
      const driversData = driversRes.ok ? await driversRes.json() : [];
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setDrivers(Array.isArray(driversData) ? driversData : []);
    } catch (err) {
      console.error("Failed to load delivery data:", err);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!user) return;
    loadAll();
  }, [user]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesQuery =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.submittedBy?.toLowerCase().includes(q);
      const matchesDate = !dateFilter || toDateOnly(o.orderDate) === dateFilter;
      return matchesQuery && matchesDate;
    });
  }, [orders, searchQuery, dateFilter]);

  const hasActiveFilters = !!(searchQuery || dateFilter);

  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, dateFilter]);

  const pagedOrders = useMemo(() => paginate(filteredOrders, page), [filteredOrders, page]);

  function clearFilters() {
    setSearchQuery("");
    setDateFilter("");
  }

  function openDetails(order: DeliveryOrder) {
    setViewing(order);
  }

  function closeDetails() {
    setViewing(null);
  }

  function openDeliveryForm(order: DeliveryOrder) {
    setSelected(order);
    setForm({
      deliveryDate: order.deliveryDate ?? todayStr(),
      deliveredDate: order.deliveredDate ?? todayStr(),
      recipientName: order.recipientName ?? "",
      driverId: order.driverId ? String(order.driverId) : "",
    });
    setFormError(null);
  }

  function closeForm() {
    setSelected(null);
    setFormError(null);
  }

  function handleSubmit() {
    if (!form.recipientName.trim() || !form.driverId || !form.deliveryDate || !form.deliveredDate) {
      setFormError("Please fill in all required fields.");
      return;
    }
    setConfirmMessage(
      `Mark order ${selected?.orderNumber} as Delivered to "${form.recipientName.trim()}"?`
    );
  }

  async function handleConfirm() {
    if (!selected) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/delivery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selected.orderID,
          deliveryDate: form.deliveryDate,
          deliveredDate: form.deliveredDate,
          recipientName: form.recipientName.trim(),
          driverId: Number(form.driverId),
          deliveryStatus: "Delivered",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update delivery information");

      setSuccessOrderNumber(selected.orderNumber);
      await loadAll();
      closeForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
      setConfirmMessage(null);
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (confirmMessage) setConfirmMessage(null);
        else if (selected && !submitting) closeForm();
        else if (viewing) closeDetails();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmMessage, selected, submitting, viewing]);

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f8fb] text-sm text-slate-400">
        Checking access…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_20%_0%,#f4f8fb_0%,#e9f1f7_55%,#dfebf3_100%)] px-5 py-8 font-sans text-slate-700 sm:px-10">
      <div className="mx-auto max-w-5xl pb-16">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6 border-b border-slate-900/10 pb-6">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
              Warehouse Staff
            </span>
            <h1 className="mt-1 text-4xl font-semibold tracking-tight text-slate-950">
              Update Delivery
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Approved orders ready for dispatch — assign a driver and mark as delivered.
            </p>
          </div>

          <Link
            href={ORDER_HISTORY_HREF}
            className="inline-flex items-center gap-2 rounded-full border border-slate-900/15 bg-white/80 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-700 backdrop-blur-sm transition hover:border-teal-600 hover:bg-teal-50 hover:text-teal-700"
          >
            View Order History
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
          </Link>
        </div>

        {/* Success Banner with link to Order History */}
        {successOrderNumber && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-5 py-4 text-xs font-medium text-emerald-800">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                ✓
              </span>
              <span>
                Delivery information for order{" "}
                <strong className="font-mono">{successOrderNumber}</strong> has been saved and moved
                to Order History.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={ORDER_HISTORY_HREF}
                className="rounded-full bg-emerald-600 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white transition hover:bg-emerald-700"
              >
                Go to Order History
              </Link>
              <button
                type="button"
                onClick={() => setSuccessOrderNumber(null)}
                className="rounded-full p-1 text-emerald-700 transition hover:bg-emerald-500/10"
                aria-label="Dismiss message"
              >
                ✕
              </button>
            </div>
          </div>
        )}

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
              placeholder="Search by order number or supervisor…"
              className="w-full rounded-full border border-slate-900/10 bg-white/70 py-2.5 pl-10 pr-4 text-xs text-slate-800 backdrop-blur-sm transition placeholder:text-slate-400 focus:border-teal-500/50 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-full border border-slate-900/10 bg-white/70 px-4 py-2.5 text-xs text-slate-700 backdrop-blur-sm focus:border-teal-500/50 focus:bg-white focus:outline-none"
            />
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

        {/* Frameless list */}
        {loading ? (
          <div className="divide-y divide-slate-900/10 border-t border-slate-900/10">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse py-6">
                <div className="h-5 w-48 rounded bg-slate-200/60" />
                <div className="mt-3 h-3 w-72 rounded bg-slate-200/40" />
              </div>
            ))}
          </div>
        ) : orders.length === 0 ? (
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
                d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"
              />
            </svg>
            <h3 className="text-xl font-semibold tracking-tight text-slate-900">
              No orders ready for delivery
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Approved orders waiting for delivery updates will appear here.
            </p>
            <Link
              href={ORDER_HISTORY_HREF}
              className="mt-6 rounded-full bg-teal-600 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-teal-700"
            >
              View Order History
            </Link>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center border-y border-slate-900/10 py-24 text-center">
            <h3 className="text-xl font-semibold tracking-tight text-slate-900">
              No matching orders
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              No orders match your search or date filter.
            </p>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="mt-6 rounded-full bg-teal-600 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-teal-700"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="border-t border-slate-900/10">
              {pagedOrders.map((o) => {
                const items = o.items ?? [];
                const total = orderTotal(items);
                const units = orderUnits(items);
                return (
                  <article key={o.orderID} className="border-b border-slate-900/10">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => openDetails(o)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openDetails(o);
                        }
                      }}
                      className="group flex w-full cursor-pointer flex-col gap-4 py-6 text-left transition hover:bg-white/40 sm:flex-row sm:items-center sm:justify-between sm:px-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <h2 className="font-mono text-base font-bold tracking-tight text-slate-950 transition group-hover:text-teal-700">
                            {o.orderNumber}
                          </h2>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-sky-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                            {o.orderStatus === "Available" ? "Approved" : o.orderStatus}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Placed on{" "}
                          <span className="font-medium text-slate-700">
                            {formatDate(o.orderDate)}
                          </span>
                          {items.length > 0 && (
                            <>
                              <span className="mx-2 text-slate-300">•</span>
                              {items.length} line{items.length === 1 ? "" : "s"} ({units} unit
                              {units === 1 ? "" : "s"})
                            </>
                          )}
                          <span className="mx-2 text-slate-300">•</span>
                          By{" "}
                          <span className="font-medium text-slate-700">
                            {o.submittedBy ?? "—"}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                        {items.length > 0 && (
                          <div className="text-left sm:text-right">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                              Order Total
                            </p>
                            <p className="text-lg font-bold tracking-tight text-slate-950">
                              {formatCurrency(total)}
                            </p>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeliveryForm(o);
                            }}
                            className="rounded-full bg-teal-600 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white transition hover:bg-teal-700"
                          >
                            Update Delivery
                          </button>
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-slate-700 transition group-hover:border-teal-600 group-hover:bg-teal-50 group-hover:text-teal-700">
                            View
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth={2}
                              stroke="currentColor"
                              className="h-3.5 w-3.5"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m8.25 4.5 7.5 7.5-7.5 7.5"
                              />
                            </svg>
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="mt-8">
              <Pagination
                page={page}
                totalItems={filteredOrders.length}
                onChange={setPage}
              />
            </div>
          </>
        )}
      </div>

      {/* Order Details Modal */}
      {viewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
          onClick={closeDetails}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 sm:px-8">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-mono text-lg font-bold tracking-tight text-slate-950">
                    {viewing.orderNumber}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-sky-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                    {viewing.orderStatus === "Available" ? "Approved" : viewing.orderStatus}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Placed on{" "}
                  <span className="font-medium text-slate-700">
                    {formatDate(viewing.orderDate)}
                  </span>
                  <span className="mx-2 text-slate-300">•</span>
                  Submitted by{" "}
                  <span className="font-medium text-slate-700">
                    {viewing.submittedBy ?? "—"}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={closeDetails}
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

            {/* Body */}
            <div className="overflow-y-auto px-6 py-6 sm:px-8">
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
                    {(viewing.items ?? []).map((item) => (
                      <tr key={item.productId} className="align-top">
                        <td className="py-4 pr-6">
                          <p className="font-semibold text-slate-900">{item.productModel}</p>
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
                    {(!viewing.items || viewing.items.length === 0) && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-xs text-slate-400">
                          No line items found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {viewing.items && viewing.items.length > 0 && (
                    <tfoot>
                      <tr className="border-t border-slate-200">
                        <td
                          colSpan={3}
                          className="pr-4 pt-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                        >
                          Total ({orderUnits(viewing.items)} unit
                          {orderUnits(viewing.items) === 1 ? "" : "s"})
                        </td>
                        <td className="whitespace-nowrap pl-4 pt-4 text-right font-mono text-base font-bold text-blue-600">
                          {formatCurrency(orderTotal(viewing.items))}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4 sm:px-8">
              <button
                type="button"
                onClick={closeDetails}
                className="rounded-full border border-slate-900/15 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-600 transition hover:bg-slate-900/5"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const order = viewing;
                  closeDetails();
                  if (order) openDeliveryForm(order);
                }}
                className="rounded-full bg-teal-600 px-6 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-teal-700"
              >
                Update Delivery Information
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delivery Details Form Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-sm"
          onClick={() => !submitting && closeForm()}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
              {selected.orderNumber}
            </span>
            <h3 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
              Delivery Details
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Enter the dispatch details to mark this order as delivered.
            </p>

            <div className="mt-5 flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Delivery Date
                  </label>
                  <input
                    type="date"
                    value={form.deliveryDate}
                    onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 focus:border-teal-500/50 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Delivered Date
                  </label>
                  <input
                    type="date"
                    value={form.deliveredDate}
                    onChange={(e) => setForm({ ...form, deliveredDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 focus:border-teal-500/50 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Recipient Name
                </label>
                <input
                  value={form.recipientName}
                  onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                  placeholder="Enter recipient's full name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500/50 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Driver
                </label>
                <select
                  value={form.driverId}
                  onChange={(e) => setForm({ ...form, driverId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 focus:border-teal-500/50 focus:bg-white focus:outline-none"
                >
                  <option value="">Select a driver…</option>
                  {drivers.map((d) => (
                    <option key={d.driverId} value={d.driverId}>
                      {d.driverName} · {d.driverPhoneNumb}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {formError && (
              <p className="mt-4 text-xs font-medium text-rose-600">{formError}</p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={closeForm}
                disabled={submitting}
                className="flex-1 rounded-full border border-slate-900/15 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-600 transition hover:bg-slate-900/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 rounded-full bg-teal-600 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-teal-700 disabled:opacity-50"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delivery Update Modal */}
      {confirmMessage && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-sm"
          onClick={() => !submitting && setConfirmMessage(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
              Confirmation
            </span>
            <h3 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">
              Confirm Delivery Update
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">{confirmMessage}</p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmMessage(null)}
                disabled={submitting}
                className="flex-1 rounded-full border border-slate-900/15 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-600 transition hover:bg-slate-900/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={submitting}
                className="flex-1 rounded-full bg-emerald-600 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? "Saving…" : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}