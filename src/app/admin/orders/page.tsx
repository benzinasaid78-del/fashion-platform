"use client";
import { useState } from "react";
import { unwrap, useAction, useAdmin, useLoad } from "@/components/admin/context";
import { Badge, ghost, input, Panel, State, Title } from "@/components/admin/ui";
import { date, money, ORDER_STATUS } from "@/lib/utils";

export default function OrdersPage() {
  const { sb, store } = useAdmin();
  const { data, error, reload } = useLoad(async () =>
    unwrap<any[]>(await sb.from("orders").select("*, order_items(*)").eq("store_id", store.id).order("created_at", { ascending: false }).limit(200)),
  );
  const [filter, setFilter] = useState("");
  const { busy, run, feedback } = useAction();
  if (!data) return <State error={error} />;

  function change(order: any, status: string) {
    if (status === "cancelled" && !window.confirm(`¿Anular el pedido #${order.number}? El stock vuelve al inventario.`)) return;
    run(async () => {
      unwrap(await sb.rpc("set_order_status", { p_order: order.id, p_status: status }));
      reload();
    }, `Pedido #${order.number} actualizado.`);
  }

  const shown = data.filter((o) => !filter || o.status === filter);

  return (
    <>
      <Title>Pedidos</Title>
      <div className="mb-3 flex gap-2">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filtrar por estado" className="border border-line bg-paper p-2">
          <option value="">Todos</option>
          {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className={ghost} onClick={reload}>Actualizar</button>
      </div>
      {feedback}
      <div className="space-y-3">
        {!shown.length && <Panel><p className="text-sm text-muted">No hay pedidos.</p></Panel>}
        {shown.map((o) => (
          <Panel key={o.id}>
            <div className="flex flex-wrap justify-between gap-2">
              <p className="font-display text-2xl">#{o.number} · {money(Number(o.total), store.currency)}</p>
              <Badge tone={o.status === "cancelled" ? "bad" : o.status === "pending" ? "warn" : "plain"}>{ORDER_STATUS[o.status]}</Badge>
            </div>
            <p className="text-sm text-muted">{date(o.created_at)}</p>
            <p className="mt-2 text-sm">{o.name} · <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a>{o.email && ` · ${o.email}`}</p>
            <p className="text-sm">{o.address}, {o.city}</p>
            {o.notes && <p className="text-sm text-muted">Nota: {o.notes}</p>}
            <ul className="mt-3 border-t border-line pt-2 text-sm">
              {o.order_items.map((i: any) => (
                <li key={i.id}>{i.quantity} × {i.name} ({i.color}, {i.size}) · {money(Number(i.unit_price), store.currency)}</li>
              ))}
            </ul>
            <label className="mt-3 block text-xs uppercase tracking-widest text-muted">
              Estado
              <select className={input} value={o.status} disabled={busy} onChange={(e) => change(o, e.target.value)}>
                {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </Panel>
        ))}
      </div>
    </>
  );
}
