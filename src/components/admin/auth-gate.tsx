"use client";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { browserSupabase } from "@/lib/supabase";
import { AdminContext, type AdminStore, useAction } from "./context";
import { AdminShell } from "./shell";
import { button, Field, ghost, input, State } from "./ui";

export function AuthGate({ children }: { children: ReactNode }) {
  const sb: any = browserSupabase();
  const [user, setUser] = useState<{ id: string; email: string } | null | undefined>(undefined);
  const [store, setStore] = useState<AdminStore | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const reloadStore = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!sb) return;
    const apply = (session: any) => setUser(session ? { id: session.user.id, email: session.user.email ?? "" } : null);
    sb.auth.getSession().then(({ data }: any) => apply(data.session));
    const { data } = sb.auth.onAuthStateChange((_event: string, session: any) => apply(session));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return setStore(undefined);
    sb.from("store_members")
      .select("stores(*)")
      .eq("user_id", userId)
      .limit(1)
      .then(({ data, error }: any) => {
        if (error) return setError(error.message);
        setError("");
        setStore(data?.[0]?.stores ?? null);
      });
  }, [sb, userId, version]);

  const center = (content: ReactNode) => <div className="mx-auto max-w-sm px-4 py-20">{content}</div>;

  if (!sb) return center(<p>The database is not configured. Add the two Supabase environment variables in Vercel, then redeploy.</p>);
  if (user === undefined) return center(<State error="" />);
  if (!user) return center(<Login sb={sb} />);
  if (error) return center(<State error={error} />);
  if (store === undefined) return center(<State error="" />);
  if (!store)
    return center(
      <>
        <p>This account ({user.email}) does not manage any store. Run supabase/owner.sql with this email.</p>
        <button className={`${ghost} mt-4`} onClick={() => sb.auth.signOut()}>Sign out</button>
      </>,
    );

  return (
    <AdminContext.Provider value={{ sb, store, email: user.email, reloadStore }}>
      <AdminShell storeName={store.name} storeHref={`/s/${store.slug}`} onSignOut={() => sb.auth.signOut()}>{children}</AdminShell>
    </AdminContext.Provider>
  );
}

function Login({ sb }: { sb: any }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, run, feedback } = useAction();

  function submit(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
    }, "Signed in");
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="font-display text-4xl">Store sign in</h1>
      <Field label="Email"><input className={input} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Field label="Password"><input className={input} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
      {feedback}
      <button className={`${button} w-full`} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
