"use client";
import { useState, type FormEvent } from "react";
import { unwrap, useAction, useAdmin } from "@/components/admin/context";
import { button, Field, input, Panel, Title } from "@/components/admin/ui";

export default function SettingsPage() {
  const { sb, store, email, reloadStore } = useAdmin();
  const s = store.settings ?? {};
  const [f, setF] = useState({
    name: store.name,
    tagline: s.tagline ?? "",
    email: s.email ?? "",
    phone: s.phone ?? "",
    address: s.address ?? "",
    heroTitle: s.hero?.title ?? "",
    heroText: s.hero?.text ?? "",
  });
  const [password, setPassword] = useState("");
  const info = useAction();
  const account = useAction();

  function saveStore(e: FormEvent) {
    e.preventDefault();
    info.run(async () => {
      const { name, heroTitle, heroText, ...contact } = f;
      const settings = { ...s, ...contact, hero: { ...s.hero, title: heroTitle, text: heroText } };
      unwrap(await sb.from("stores").update({ name: name.trim(), settings }).eq("id", store.id));
      reloadStore();
    }, "Store saved.");
  }

  function savePassword(e: FormEvent) {
    e.preventDefault();
    account.run(async () => {
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw new Error(error.message);
      setPassword("");
    }, "Password changed.");
  }

  const text = (label: string, key: keyof typeof f, type = "text") => (
    <Field label={label}><input className={input} type={type} required={key === "name"} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} /></Field>
  );

  return (
    <>
      <Title>Settings</Title>
      <div className="grid gap-3 md:grid-cols-2">
        <Panel title="Store information">
          <form onSubmit={saveStore} className="space-y-3">
            {text("Store name", "name")}
            {text("Tagline", "tagline")}
            {text("Contact email", "email", "email")}
            {text("Phone", "phone", "tel")}
            {text("Address", "address")}
            {text("Homepage title", "heroTitle")}
            {text("Homepage text", "heroText")}
            {info.feedback}
            <button className={button} disabled={info.busy}>Save</button>
          </form>
        </Panel>
        <Panel title={`Account · ${email}`}>
          <form onSubmit={savePassword} className="space-y-3">
            <Field label="New password (8+ characters)"><input className={input} type="password" minLength={8} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            {account.feedback}
            <button className={button} disabled={account.busy}>Change password</button>
          </form>
          <p className="mt-6 text-sm text-muted">Logo, colors, banners and social links arrive in Phase 3.</p>
        </Panel>
      </div>
    </>
  );
}
