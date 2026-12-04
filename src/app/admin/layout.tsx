import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/shell";
import { DEMO_STORE_ID, getStore } from "@/lib/repository";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const store = await getStore(DEMO_STORE_ID);
  if (!store) notFound();
  return <AdminShell storeName={store.name} storeHref={`/s/${store.slug}`}>{children}</AdminShell>;
}
