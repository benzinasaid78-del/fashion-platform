"use client";
import { useState } from "react";
import type { Product } from "@/lib/types";
import { stockLevel } from "@/lib/utils";

const cell = { ok: "", low: "bg-[#f3e2b8]", out: "bg-[#f2d5d0] text-sale" };

/** Stock per colour and size for one product. */
export function StockMatrix({ products }: { products: Product[] }) {
  const [id, setId] = useState(products[0]?.id ?? "");
  const product = products.find((p) => p.id === id);
  if (!product) return <p className="text-sm text-muted">No products yet.</p>;
  return (
    <>
      <select value={id} onChange={(e) => setId(e.target.value)} aria-label="Product" className="mb-4 w-full border border-line bg-paper p-2 text-sm md:w-80">
        {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <div className="overflow-x-auto">
        <table className="w-full text-center text-sm">
          <thead>
            <tr>
              <th className="p-2 text-left font-normal text-muted">Color / Size</th>
              {product.sizes.map((s) => <th key={s} className="p-2 font-normal">{s}</th>)}
            </tr>
          </thead>
          <tbody>
            {product.colors.map((c) => (
              <tr key={c.name}>
                <th className="p-2 text-left font-normal">{c.name}</th>
                {product.sizes.map((s) => {
                  const units = product.variants.find((v) => v.color === c.name && v.size === s)?.stock ?? 0;
                  return <td key={s} className={`border border-line p-3 ${cell[stockLevel(units)]}`}>{units}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
