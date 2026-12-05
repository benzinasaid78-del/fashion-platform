"use client";
// The bag is remembered in this browser only. Prices and stock are re-checked by the database.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export interface CartItem {
  variantId: string;
  slug: string;
  name: string;
  color: string;
  size: string;
  price: number;
  quantity: number;
  max: number;
}

interface Cart {
  items: CartItem[];
  count: number;
  total: number;
  add: (item: Omit<CartItem, "quantity">) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
}

const CartContext = createContext<Cart | null>(null);

export function CartProvider({ storageKey, children }: { storageKey: string; children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      if (Array.isArray(saved)) setItems(saved);
    } catch {}
    setLoaded(true);
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {}
  }, [items, loaded, storageKey]);

  const cart: Cart = {
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    total: items.reduce((n, i) => n + i.price * i.quantity, 0),
    add: (item) =>
      setItems((list) =>
        list.some((i) => i.variantId === item.variantId)
          ? list.map((i) => (i.variantId === item.variantId ? { ...i, ...item, quantity: Math.min(i.quantity + 1, item.max) } : i))
          : [...list, { ...item, quantity: 1 }],
      ),
    setQuantity: (id, q) => setItems((list) => list.map((i) => (i.variantId === id ? { ...i, quantity: Math.max(1, Math.min(q, i.max)) } : i))),
    remove: (id) => setItems((list) => list.filter((i) => i.variantId !== id)),
    clear: () => setItems([]),
  };

  return <CartContext.Provider value={cart}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("useCart must be used inside CartProvider");
  return cart;
}
