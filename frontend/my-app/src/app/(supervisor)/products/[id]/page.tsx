"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useCart, type CartItem } from "@/src/app/contexts/CartContext";
import CartNavBar from "@/src/app/components/CartNavBar";
import { formatCurrency } from "@/src/lib/format";
import { useAuthGuard } from "@/src/lib/useAuthGuard";

interface Product {
  productID?: number;
  productCode?: string;
  productModel?: string;
  productPrice?: number;
  handInStock?: number;
  productQuantity?: number;
  productImage?: string;
  productStatus?: string;
  productDescription?: string;
  categoryName?: string;
  brandName?: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

function QuantityPicker({ product }: { product: Omit<CartItem, "quantity"> }) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState("");
  const soldOut =
    product.productStatus === "Not Available" || product.productQuantity === 0;

  return (
    <div className="mt-8">
      <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
        Order Quantity
      </p>

      <div className="flex flex-wrap items-center gap-4">
        <div className="inline-flex items-center rounded-full border border-slate-900/15 bg-white/70 px-1.5 py-1 backdrop-blur-sm">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={soldOut}
            onClick={() => {
              setQuantity((q) => String(Math.max(1, Number(q) - 1)));
              setError("");
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-slate-600 transition hover:bg-slate-900/5 hover:text-slate-950 disabled:opacity-40"
          >
            −
          </button>
          <input
            type="text"
            inputMode="numeric"
            aria-label="Quantity"
            value={quantity}
            disabled={soldOut}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              setQuantity(e.target.value.replace(/\D/g, ""));
              setError("");
            }}
            className="w-14 bg-transparent text-center font-mono text-base font-semibold text-slate-900 outline-none disabled:opacity-40"
          />
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={soldOut}
            onClick={() => {
              setQuantity((q) =>
                String(Math.min(product.productQuantity, Number(q) + 1))
              );
              setError("");
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-slate-600 transition hover:bg-slate-900/5 hover:text-slate-950 disabled:opacity-40"
          >
            +
          </button>
        </div>

        <button
          type="button"
          disabled={soldOut}
          onClick={() => setError(addItem(product, Number(quantity)).error ?? "")}
          className="h-12 flex-1 rounded-full bg-slate-900 px-8 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-slate-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
        >
          {soldOut ? "Unavailable" : "Add to Cart"}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}

export default function ProductDetailPage() {
  const params = useParams();
  const productId = params?.id as string;

  const user = useAuthGuard("supervisor");

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // --- Fetch Product Detail ---
  useEffect(() => {
    if (!user || !productId) return;

    let cancelled = false;

    async function loadProduct() {
      setLoading(true);
      setNotFound(false);
      try {
        const res = await fetch(`${API_BASE}/api/products/${productId}`);
        if (res.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }
        if (!res.ok) throw new Error("Failed to load product");
        const data = await res.json();
        if (!cancelled) setProduct(data);
      } catch (err) {
        console.error("Failed to fetch product detail:", err);
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProduct();
    return () => {
      cancelled = true;
    };
  }, [user, productId]);

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f8fb] text-sm text-slate-400">
        Checking access…
      </div>
    );
  }

  const isUnavailable = product?.productStatus === "Not Available";
  const isOutOfStock = (product?.productQuantity ?? 0) === 0 && !isUnavailable;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_20%_0%,#f4f8fb_0%,#e9f1f7_55%,#dfebf3_100%)] px-5 pb-20 sm:px-10 font-sans text-slate-700">
      <div className="mx-auto max-w-6xl">
        <CartNavBar />

        {loading ? (
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-16">
            <div className="h-[380px] animate-pulse rounded-2xl bg-slate-200/50 md:h-[500px]" />
            <div className="flex flex-col justify-center gap-4">
              <div className="h-3.5 w-32 animate-pulse rounded bg-slate-200/50" />
              <div className="h-10 w-3/4 animate-pulse rounded bg-slate-200/50" />
              <div className="h-8 w-1/3 animate-pulse rounded bg-slate-200/50" />
              <div className="mt-6 h-12 w-full animate-pulse rounded-full bg-slate-200/50" />
            </div>
          </div>
        ) : notFound || !product ? (
          <div className="flex flex-col items-center justify-center border-y border-slate-900/10 py-24 text-center">
            <h3 className="text-2xl font-semibold tracking-tight text-slate-900">
              Product not found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              This item may have been removed or is no longer listed.
            </p>
            <Link
              href="/products"
              className="mt-6 rounded-full bg-slate-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-slate-800"
            >
              Back to Product Directory
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-2 md:gap-16 lg:gap-20">
            {/* Product Image — open on canvas */}
            <div className="group relative flex h-[360px] items-center justify-center md:sticky md:top-28 md:h-[520px]">
              {product.productImage ? (
                <img
                  src={product.productImage}
                  alt={product.productModel ?? "Product Image"}
                  className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-105"
                />
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1"
                  stroke="currentColor"
                  className="h-20 w-20 text-slate-300"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
                  />
                </svg>
              )}
            </div>

            {/* Details Column — open typography & hairlines */}
            <div className="flex flex-col md:pt-4">
              {/* Meta breadcrumb */}
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-slate-400">
                <span className="font-semibold text-blue-600">
                  {product.brandName ?? "Generic"}
                </span>
                {product.categoryName && (
                  <>
                    <span className="text-slate-300">/</span>
                    <span>{product.categoryName}</span>
                  </>
                )}
                <span className="text-slate-300">/</span>
                <span>{product.productCode ?? "N/A"}</span>
              </div>

              {/* Title */}
              <h1 className="mt-3 text-4xl font-semibold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl">
                {product.productModel ?? "Unnamed Product"}
              </h1>

              {/* Price + Inline status */}
              <div className="mt-5 flex flex-wrap items-baseline gap-4">
                <p className="text-3xl font-semibold tracking-tight text-blue-600">
                  {formatCurrency(product.productPrice)}
                </p>

                {isUnavailable ? (
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    • Not Available
                  </span>
                ) : isOutOfStock ? (
                  <span className="text-xs font-semibold uppercase tracking-wider text-rose-600">
                    • Out of Stock
                  </span>
                ) : (
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                    • In Stock
                  </span>
                )}
              </div>

              {/* Stock Comparison — hairline dividers, no boxes */}
              <div className="mt-8 flex items-center gap-12 border-y border-slate-900/10 py-5">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Warehouse Stock
                  </p>
                  <p
                    className={`mt-1 text-xl font-bold ${
                      isUnavailable
                        ? "text-slate-500"
                        : isOutOfStock
                        ? "text-rose-600"
                        : "text-emerald-600"
                    }`}
                  >
                    {isUnavailable ? "N/A" : `${product.productQuantity ?? 0} units`}
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Your Hand-in-Stock
                  </p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {product.handInStock ?? 0} units
                  </p>
                </div>
              </div>

              {/* Quantity Picker + Add to Cart */}
              <QuantityPicker
                key={product.productID}
                product={{
                  productID: product.productID ?? 0,
                  productCode: product.productCode,
                  productModel: product.productModel,
                  productPrice: Number(product.productPrice ?? 0),
                  productImage: product.productImage,
                  handInStock: product.handInStock ?? 0,
                  productQuantity: product.productQuantity ?? 0,
                  productStatus: product.productStatus,
                }}
              />

              {/* Description & hairline spec list */}
              <div className="mt-10">
                {product.productDescription && (
                  <p className="mb-6 text-sm leading-relaxed text-slate-600">
                    {product.productDescription}
                  </p>
                )}

                <dl className="divide-y divide-slate-900/10 border-t border-slate-900/10 text-xs">
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-slate-500">SKU / Code</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {product.productCode ?? "N/A"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-slate-500">Brand</dt>
                    <dd className="font-semibold text-slate-900">
                      {product.brandName ?? "Generic"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-slate-500">Category</dt>
                    <dd className="font-semibold text-slate-900">
                      {product.categoryName ?? "General"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-slate-500">Status</dt>
                    <dd className="font-semibold text-slate-900">
                      {product.productStatus ?? "Available"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}