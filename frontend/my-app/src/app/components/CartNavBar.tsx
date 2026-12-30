"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCart } from "@/src/app/contexts/CartContext";
import { formatCurrency } from "@/src/lib/format";

export default function CartNavBar() {
  const { items, totalCount, distinctCount, totalPrice } = useCart();
  const [landed, setLanded] = useState(0);
  const cartRef = useRef<HTMLSpanElement>(null);
  const prevItems = useRef(items);
  const origin = useRef<{ x: number; y: number } | null>(null);

  // Remember where the user clicked (or pressed a key), so the flight starts there
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      origin.current = { x: e.clientX, y: e.clientY };
    };
    const onKey = (e: KeyboardEvent) => {
      const r = (e.target as HTMLElement).getBoundingClientRect();
      origin.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, []);

  useEffect(() => {
    const before = prevItems.current;
    prevItems.current = items;

    const item = items.find(
      (i) => i.quantity > (before.find((b) => b.productID === i.productID)?.quantity ?? 0)
    );
    const from = origin.current;
    const cart = cartRef.current;
    // No click yet means the cart is only loading from storage
    if (!item || !from || !cart) return;

    const amount =
      item.quantity - (before.find((b) => b.productID === item.productID)?.quantity ?? 0);
    const land = () => {
      setLanded(amount);
      cart.animate(
        [
          { boxShadow: "0 0 0 0 rgba(30,58,138,0.6)" },
          { boxShadow: "0 0 0 16px rgba(30,58,138,0)" },
        ],
        { duration: 600, easing: "ease-out" }
      );
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      land();
      return;
    }

    const flyer = document.createElement(item.productImage ? "img" : "div");
    if (item.productImage) (flyer as HTMLImageElement).src = item.productImage;
    flyer.className =
      "pointer-events-none fixed z-50 h-20 w-20 rounded-full bg-blue-900 object-cover shadow-2xl";
    flyer.style.left = `${from.x - 40}px`;
    flyer.style.top = `${from.y - 40}px`;
    document.body.appendChild(flyer);

    const to = cart.getBoundingClientRect();
    const dx = to.left + to.width / 2 - from.x;
    const dy = to.top + to.height / 2 - from.y;

    // Curved path: lift up first, then dive into the cart
    const flight = flyer.animate(
      [
        { transform: "translate(0, 0) scale(1)", opacity: 1 },
        { transform: `translate(${dx * 0.4}px, ${dy - 90}px) scale(0.8)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.2)`, opacity: 0.4 },
      ],
      { duration: 800, easing: "cubic-bezier(0.45, 0, 0.25, 1)" }
    );
    flight.onfinish = () => {
      flyer.remove();
      land();
    };
  }, [items]);

  useEffect(() => {
    if (!landed) return;
    const timer = setTimeout(() => setLanded(0), 1800);
    return () => clearTimeout(timer);
  }, [landed, totalCount]);

  return (
    <nav className="sticky top-0 z-30 mb-10 flex items-center justify-between gap-4 border-b border-slate-900/10 bg-[#f4f8fb]/80 pb-4 pt-6 backdrop-blur-md">
      <Link
        href="/products"
        className="group text-sm font-medium text-slate-600 transition hover:text-blue-900"
      >
        <span className="mr-2 inline-block transition-transform group-hover:-translate-x-1">←</span>
        All products
      </Link>

      <Link
        href="/cart"
        aria-label={`Cart, ${distinctCount} items`}
        className="group flex items-center gap-3"
      >
        <span role="status" className="text-right">
          <span
            className={`block text-[11px] font-medium ${
              landed ? "text-emerald-600" : "text-slate-500"
            }`}
          >
            {landed ? `${landed} added` : "Your cart"}
          </span>
        </span>
        <span
          ref={cartRef}
          className="relative flex h-12 w-12 items-center justify-center rounded-full bg-blue-900 text-white transition group-hover:bg-blue-950"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            className="h-5 w-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
            />
          </svg>
          {distinctCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-[#f4f8fb] bg-slate-900 px-1 text-[10px] font-bold">
              {distinctCount}
            </span>
          )}
        </span>
      </Link>
    </nav>
  );
}