"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/src/app/contexts/CartContext";
import { formatCurrency } from "@/src/lib/format";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

// Shelf stock at or below this is flagged as a restock candidate on the cart page.
const LOW_STOCK_THRESHOLD = 5;

interface SuggestibleProduct {
  productID: number;
  productCode?: string;
  productModel?: string;
  productPrice?: number;
  handInStock?: number;
  productQuantity?: number;
  productImage?: string;
  productStatus?: string;
  categoryName?: string;
  brandName?: string;
}

interface OrderSummary {
  orderNumber: string;
  orderDate: Date;
  totalUnits: number;
  totalAmount: number;
  items: {
    productID: number;
    productCode?: string;
    productModel?: string;
    productPrice: number;
    quantity: number;
  }[];
}

function Stepper({
  value,
  max = 999,
  onChange,
}: {
  value: number;
  max?: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="inline-flex items-center rounded-full border border-slate-900/15 bg-white/70 px-1 py-0.5 backdrop-blur-sm">
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={() => onChange(Math.max(0, value - 1))}
        className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900"
      >
        −
      </button>
      <input
        type="number"
        min={1}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-10 bg-transparent text-center font-mono text-xs font-semibold text-slate-800 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={() => onChange(Math.min(max, value + 1))}
        className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900"
      >
        +
      </button>
    </div>
  );
}

function RestockSuggestions({
  products,
  loading,
  addedIds,
  onAdd,
}: {
  products: SuggestibleProduct[];
  loading: boolean;
  addedIds: Set<number>;
  onAdd: (product: SuggestibleProduct) => void;
}) {
  if (loading || products.length === 0) return null;

  return (
    <section className="mt-14 rounded-3xl border border-amber-200/80 bg-amber-50/50 p-5 shadow-[0_12px_32px_-20px_rgba(180,83,9,0.18)] backdrop-blur-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="2"
            stroke="currentColor"
            className="h-4 w-4"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-8.25 3.75h.008v.008h-.008v-.008Z"
            />
          </svg>
        </div>
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-600">
            Low Shelf Stock
          </p>
          <h2 className="mt-0.5 text-lg font-semibold tracking-tight text-slate-900">
            Recommended to restock
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Items with {LOW_STOCK_THRESHOLD} or fewer units remaining on the shelf.
          </p>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {products.map((p) => {
          const added = addedIds.has(p.productID);
          return (
            <div
              key={p.productID}
              className="group flex w-44 flex-shrink-0 flex-col rounded-2xl border border-amber-200/60 bg-white/90 p-3 shadow-sm transition hover:bg-white hover:shadow-md"
            >
              <Link
                href={`/products/${p.productID}`}
                className="mb-3 flex h-24 w-full items-center justify-center overflow-hidden rounded-xl bg-slate-50 transition"
              >
                {p.productImage ? (
                  <img
                    src={p.productImage}
                    alt={p.productModel ?? ""}
                    className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="1"
                    stroke="currentColor"
                    className="h-7 w-7 text-slate-300"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
                    />
                  </svg>
                )}
              </Link>

              <p className="line-clamp-2 min-h-[34px] text-xs font-semibold leading-snug text-slate-800">
                {p.productModel ?? "Unnamed Product"}
              </p>

              <span className="mt-1.5 inline-flex w-fit items-center rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                {p.handInStock ?? 0} left on shelf
              </span>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                <p className="text-xs font-bold text-slate-900">
                  {formatCurrency(p.productPrice)}
                </p>
                <button
                  onClick={() => onAdd(p)}
                  disabled={added}
                  className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white transition ${
                    added
                      ? "bg-emerald-600"
                      : "bg-slate-900 hover:bg-slate-800"
                  }`}
                >
                  {added ? "Added ✓" : "+ Add"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function CartPage() {
  const { items, addItem, updateQuantity, removeItem } = useCart();
  const router = useRouter();

  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderSummary, setOrderSummary] = useState<OrderSummary | null>(null);

  // --- Restock suggestions ---
  const [allProducts, setAllProducts] = useState<SuggestibleProduct[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const [addedSuggestionIds, setAddedSuggestionIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    let cancelled = false;

    async function loadSuggestions() {
      setLoadingSuggestions(true);
      try {
        const res = await fetch(`${API_BASE}/api/products/menu`);
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) setAllProducts(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Failed to load restock suggestions:", err);
      } finally {
        if (!cancelled) setLoadingSuggestions(false);
      }
    }

    loadSuggestions();
    return () => {
      cancelled = true;
    };
  }, []);

  const suggestions = useMemo(() => {
    const cartIds = new Set(items.map((i) => i.productID));
    return allProducts
      .filter((p) => !cartIds.has(p.productID))
      .filter((p) => p.productStatus !== "Not Available")
      .filter((p) => (p.productQuantity ?? 0) > 0)
      .filter((p) => (p.handInStock ?? 0) <= LOW_STOCK_THRESHOLD)
      .sort((a, b) => (a.handInStock ?? 0) - (b.handInStock ?? 0))
      .slice(0, 8);
  }, [allProducts, items]);

  function handleAddSuggestion(product: SuggestibleProduct) {
    const result = addItem(
      {
        productID: product.productID,
        productCode: product.productCode,
        productModel: product.productModel,
        productPrice: Number(product.productPrice ?? 0),
        productImage: product.productImage,
        handInStock: product.handInStock ?? 0,
        productQuantity: product.productQuantity ?? 0,
        productStatus: product.productStatus,
      },
      1
    );
    if (result.ok) {
      setAddedSuggestionIds((prev) => new Set(prev).add(product.productID));
    }
  }

  // --- Selection state ---
  const [selectedIds, setSelectedIds] = useState<Set<number>>(
    () => new Set(items.map((i) => i.productID))
  );

  useEffect(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      items.forEach((i) => next.add(i.productID));
      return next;
    });
  }, [items]);

  function toggleItem(productID: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(productID)) next.delete(productID);
      else next.add(productID);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelectedIds((prev) =>
      prev.size === items.length ? new Set() : new Set(items.map((i) => i.productID))
    );
  }

  const selectedItems = items.filter((i) => selectedIds.has(i.productID));
  const selectedCount = selectedItems.reduce((sum, i) => sum + i.quantity, 0);
  const selectedTotal = selectedItems.reduce((sum, i) => sum + i.quantity * i.productPrice, 0);

  async function handleConfirmOrder() {
    setSubmitting(true);
    setError(null);
    try {
      const stored = localStorage.getItem("user");
      const user = stored ? JSON.parse(stored) : null;
      if (!user?.userId) throw new Error("Missing user session. Please log in again.");

      if (selectedItems.length === 0) {
        throw new Error("Select at least one item to order.");
      }

      const invalidQuantity = selectedItems.find((i) => !i.quantity || i.quantity <= 0);
      if (invalidQuantity) {
        throw new Error("Please enter a value greater than 0");
      }

      const overWarehouseStock = selectedItems.find(
        (i) => i.quantity > (i.productQuantity ?? 0)
      );
      if (overWarehouseStock) {
        throw new Error(
          `Only ${overWarehouseStock.productQuantity} unit(s) of "${overWarehouseStock.productModel}" are available from the warehouse.`
        );
      }

      const res = await fetch(`${API_BASE}/api/place-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.userId,
          items: selectedItems.map((i) => ({ productId: i.productID, quantity: i.quantity })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to place order");

      setOrderSummary({
        orderNumber: data.orderNumber,
        orderDate: new Date(),
        totalUnits: selectedCount,
        totalAmount: selectedTotal,
        items: selectedItems.map((i) => ({
          productID: i.productID,
          productCode: i.productCode,
          productModel: i.productModel,
          productPrice: i.productPrice,
          quantity: i.quantity,
        })),
      });
      selectedItems.forEach((i) => removeItem(i.productID));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
      setConfirming(false);
    }
  }

  // ---- Success state ----
  if (orderSummary) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_20%_0%,#f4f8fb_0%,#e9f1f7_55%,#dfebf3_100%)] px-5 py-16 font-sans text-slate-700 sm:px-10">
        <div className="mx-auto max-w-2xl">
          {/* Header */}
          <div className="flex flex-col items-center text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-8 w-8"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
              Order Confirmed
            </span>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Order placed successfully
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              We&apos;ve sent your restock request to the warehouse for approval.
            </p>
          </div>

          {/* Order metadata row */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-y border-slate-900/10 py-5 sm:grid-cols-3">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Order Number
              </p>
              <p className="mt-1 font-mono text-base font-bold text-slate-950">
                {orderSummary.orderNumber}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Order Date
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {orderSummary.orderDate.toLocaleDateString("en-MY", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Status
              </p>
              <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-700">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Pending Approval
              </span>
            </div>
          </div>

          {/* Ordered items summary */}
          <div className="mt-6">
            <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              Order Summary
            </p>
            <div className="divide-y divide-slate-900/10 border-t border-slate-900/10">
              {orderSummary.items.map((item) => (
                <div
                  key={item.productID}
                  className="flex items-start justify-between gap-4 py-3.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      {item.productModel || "Unnamed Product"}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {item.productCode ?? "N/A"} • Qty: {item.quantity} ×{" "}
                      {formatCurrency(item.productPrice)}
                    </p>
                  </div>
                  <p className="flex-shrink-0 whitespace-nowrap font-mono text-sm font-bold text-slate-950">
                    {formatCurrency(item.quantity * item.productPrice)}
                  </p>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-2 flex items-center justify-between border-t border-slate-900/15 pt-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total ({orderSummary.totalUnits} unit{orderSummary.totalUnits === 1 ? "" : "s"})
              </span>
              <span className="font-mono text-2xl font-bold tracking-tight text-blue-600">
                {formatCurrency(orderSummary.totalAmount)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/orders"
              className="rounded-full border border-slate-900/15 bg-white/60 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-700 transition hover:bg-white"
            >
              View My Orders
            </Link>
            <button
              onClick={() => router.push("/products")}
              className="rounded-full bg-slate-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-slate-800"
            >
              Back to Products
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---- Empty state ----
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_20%_0%,#f4f8fb_0%,#e9f1f7_55%,#dfebf3_100%)] px-5 pb-20 pt-8 sm:px-10 font-sans text-slate-700">
        <div className="mx-auto max-w-5xl">
          <Link
            href="/products"
            className="group mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-950"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
              className="h-4 w-4 transition-transform group-hover:-translate-x-1"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>
            All Products
          </Link>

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
                d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
              />
            </svg>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Your cart is empty
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Add products from the catalog to start a restock order.
            </p>
            <Link
              href="/products"
              className="mt-6 rounded-full bg-slate-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-slate-800"
            >
              Browse Products
            </Link>
          </div>

          <RestockSuggestions
            products={suggestions}
            loading={loadingSuggestions}
            addedIds={addedSuggestionIds}
            onAdd={handleAddSuggestion}
          />
        </div>
      </div>
    );
  }

  // ---- Cart with items ----
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_20%_0%,#f4f8fb_0%,#e9f1f7_55%,#dfebf3_100%)] px-5 pb-20 pt-6 sm:px-10 font-sans text-slate-700">
      <div className="mx-auto max-w-6xl">
        {/* Top bar */}
        <div className="mb-8 border-b border-slate-900/10 pb-4">
          <Link
            href="/products"
            className="group inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-950"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
              className="h-4 w-4 transition-transform group-hover:-translate-x-1"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>
            All Products
          </Link>
        </div>

        {/* Heading aligned with Select all */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
              Stock Management System
            </span>
            <h1 className="mt-1 text-4xl font-semibold tracking-tight text-slate-950">
              Review Your Cart
            </h1>
          </div>

          <label className="flex cursor-pointer items-center gap-2 pb-1 text-xs font-medium text-slate-600 transition hover:text-slate-950">
            <input
              type="checkbox"
              checked={items.length > 0 && selectedIds.size === items.length}
              ref={(el) => {
                if (el) el.indeterminate = selectedIds.size > 0 && selectedIds.size < items.length;
              }}
              onChange={toggleSelectAll}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
            />
            Select all ({items.length})
          </label>
        </div>

        {/* Two-column open layout */}
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left: Items list */}
          <div className="divide-y divide-slate-900/10 border-t border-slate-900/10 lg:col-span-8">
            {items.map((item) => (
              <div
                key={item.productID}
                className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:gap-5"
              >
                <div className="flex items-center gap-4">
                  {/* Select */}
                  <input
                    type="checkbox"
                    checked={selectedIds.has(item.productID)}
                    onChange={() => toggleItem(item.productID)}
                    aria-label={`Select ${item.productModel}`}
                    className="h-4 w-4 flex-shrink-0 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
                  />

                  {/* Image */}
                  <Link
                    href={`/products/${item.productID}`}
                    className="flex h-20 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/70 transition hover:bg-white"
                  >
                    {item.productImage ? (
                      <img
                        src={item.productImage}
                        alt={item.productModel}
                        className="h-full w-full object-contain p-1.5"
                      />
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth="1"
                        stroke="currentColor"
                        className="h-7 w-7 text-slate-300"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
                        />
                      </svg>
                    )}
                  </Link>
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${item.productID}`}
                    className="line-clamp-2 text-sm font-semibold text-slate-900 transition hover:text-blue-600"
                  >
                    {item.productModel || "Unnamed Product"}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-400">
                    <span>{item.productCode ?? "N/A"}</span>
                    <span>•</span>
                    {item.productStatus === "Not Available" ? (
                      <span className="font-semibold text-slate-500">Not Available</span>
                    ) : item.productQuantity === 0 ? (
                      <span className="font-semibold text-rose-600">Out of Stock</span>
                    ) : (
                      <span className="font-semibold text-emerald-600">
                        {item.productQuantity} in warehouse
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatCurrency(item.productPrice)} each
                  </p>
                </div>

                {/* Stepper + Subtotal + Remove */}
                <div className="flex items-center justify-between gap-5 sm:justify-end">
                  <Stepper
                    value={item.quantity}
                    max={item.productQuantity || 1}
                    onChange={(next) => updateQuantity(item.productID, next)}
                  />
                  <p className="w-24 text-right text-sm font-bold text-slate-950">
                    {formatCurrency(item.quantity * item.productPrice)}
                  </p>
                  <button
                    onClick={() => removeItem(item.productID)}
                    aria-label="Remove item"
                    className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-600"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="1.8"
                      stroke="currentColor"
                      className="h-4 w-4"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Sticky Summary (no heavy box) */}
          <aside className="border-t border-slate-900/10 pt-6 lg:sticky lg:top-10 lg:col-span-4">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              Order Summary
            </h2>

            {/* Selected products list */}
            {selectedItems.length > 0 ? (
              <ul className="mt-4 max-h-56 divide-y divide-slate-900/5 overflow-y-auto pr-1 text-xs">
                {selectedItems.map((item) => (
                  <li
                    key={item.productID}
                    className="flex items-start justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-800">
                        {item.productModel || "Unnamed Product"}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                        Qty: {item.quantity}
                      </p>
                    </div>
                    <span className="flex-shrink-0 font-mono font-semibold text-slate-700">
                      {formatCurrency(item.quantity * item.productPrice)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-xs italic text-slate-400">
                No products selected.
              </p>
            )}

            <dl className="mt-4 space-y-3 border-t border-slate-900/10 pt-4 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <dt>Selected lines</dt>
                <dd className="font-medium text-slate-900">{selectedItems.length}</dd>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <dt>Total units</dt>
                <dd className="font-medium text-slate-900">{selectedCount}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-900/10 pt-4">
                <dt className="font-semibold text-slate-900">Total</dt>
                <dd className="text-2xl font-bold tracking-tight text-blue-600">
                  {formatCurrency(selectedTotal)}
                </dd>
              </div>
            </dl>

            {error && (
              <p className="mt-4 text-xs font-medium text-rose-600">{error}</p>
            )}

            <button
              onClick={() => setConfirming(true)}
              disabled={selectedItems.length === 0}
              className="mt-6 w-full rounded-full bg-slate-900 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Make Order
            </button>
          </aside>
        </div>

        {/* Restock Suggestions Box */}
        <RestockSuggestions
          products={suggestions}
          loading={loadingSuggestions}
          addedIds={addedSuggestionIds}
          onAdd={handleAddSuggestion}
        />
      </div>

      {/* Confirmation Modal */}
      {confirming && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-4 backdrop-blur-sm"
          onClick={() => !submitting && setConfirming(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
              Confirmation
            </span>
            <h3 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
              Confirm order
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Please review your selected items before submitting.
            </p>

            {/* Summary list */}
            <div className="mt-5 max-h-56 divide-y divide-slate-100 overflow-y-auto border-y border-slate-100 pr-1">
              {selectedItems.map((item) => (
                <div
                  key={item.productID}
                  className="flex items-start justify-between gap-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {item.productModel || "Unnamed Product"}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {item.productCode ?? "N/A"} • {item.quantity} ×{" "}
                      {formatCurrency(item.productPrice)}
                    </p>
                  </div>
                  <span className="flex-shrink-0 whitespace-nowrap font-mono text-xs font-bold text-slate-900">
                    {formatCurrency(item.quantity * item.productPrice)}
                  </span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total ({selectedCount} unit{selectedCount === 1 ? "" : "s"})
              </span>
              <span className="font-mono text-xl font-bold tracking-tight text-blue-600">
                {formatCurrency(selectedTotal)}
              </span>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                disabled={submitting}
                className="flex-1 rounded-full border border-slate-200 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmOrder}
                disabled={submitting}
                className="flex-1 rounded-full bg-slate-900 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-slate-800 disabled:opacity-50"
              >
                {submitting ? "Placing…" : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}