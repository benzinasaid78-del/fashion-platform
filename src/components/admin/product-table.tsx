"use client";
import { useState } from "react";
import type { Product } from "@/lib/types";
import { finalPrice, money, stockLevel, totalStock } from "@/lib/utils";
import { Badge, DataTable, stockTone } from "./ui";

export function ProductTable({ products, categoryNames }: { products: Product[]; categoryNames: Record<string, string> }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const shown = products.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(query.toLowerCase()) && (!status || p.status === status));
  return (
    <>
      <div className="mb-4 flex gap-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or SKU" aria-label="Search products" className="min-w-0 flex-1 border border-line bg-paper px-3 py-2 text-sm" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="border border-line bg-paper px-2 text-sm">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      <DataTable
        head={["Product", "SKU", "Category", "Price", "Stock", "Status"]}
        rows={shown.map((p) => ({
          key: p.id,
          cells: [p.name, p.sku, categoryNames[p.categoryId], money(finalPrice(p)), <Badge key="s" tone={stockTone[stockLevel(totalStock(p))]}>{totalStock(p)} units</Badge>, <Badge key="t">{p.status}</Badge>],
        }))}
      />
    </>
  );
}
