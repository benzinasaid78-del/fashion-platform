import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthGate } from "@/components/admin/auth-gate";

export const metadata: Metadata = { title: "Administración", robots: { index: false }, manifest: "/admin/manifest.webmanifest", icons: { apple: "/icons/admin-192.png" }, appleWebApp: { capable: true, title: "Admin", statusBarStyle: "default" } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AuthGate>{children}</AuthGate>;
}
