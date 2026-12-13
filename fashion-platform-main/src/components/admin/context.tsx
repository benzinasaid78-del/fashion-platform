"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export interface AdminStore {
  id: string;
  slug: string;
  name: string;
  currency: string;
  settings: any;
}
export interface Admin {
  sb: any;
  store: AdminStore;
  email: string;
  reloadStore: () => void;
}

export const AdminContext = createContext<Admin | null>(null);
export function useAdmin() {
  const admin = useContext(AdminContext);
  if (!admin) throw new Error("Sin sesión");
  return admin;
}

/** Turns a Supabase result into data, or throws a readable error. */
export function unwrap<T = any>(result: { data: unknown; error: { message: string; code?: string } | null }): T {
  const e = result.error;
  if (e) {
    if (e.code === "23505") throw new Error("Ese nombre o referencia ya existe.");
    if (e.code === "23503") throw new Error("Está en uso. Mueve o elimina antes sus productos y subcategorías.");
    if (e.code === "23514") throw new Error("Hay un valor no permitido (revisa precios, stock y fechas).");
    throw new Error(e.message);
  }
  return result.data as T;
}

/** Loading, error and reload state for a page's data. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    load().then(
      (d) => live && (setData(d), setError("")),
      (e) => live && setError(e.message),
    );
    return () => {
      live = false;
    };
    // load is recreated each render; reload() is the explicit trigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);
  return { data, error, reload: useCallback(() => setVersion((v) => v + 1), []) };
}

/** Runs a save action with busy state and success / error feedback. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMessage({ ok: true, text: success });
      return true;
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Algo ha fallado" });
      return false;
    } finally {
      setBusy(false);
    }
  }
  const feedback: ReactNode = message && (
    <p role="status" className={`my-3 border p-3 text-sm ${message.ok ? "border-line bg-beige" : "border-sale text-sale"}`}>{message.text}</p>
  );
  return { busy, run, feedback };
}
