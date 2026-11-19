"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { adminAddNote, adminCancelOrder, adminProcessRefund, adminRetryRefund, updateOrderStatus, type ActionResult } from "../actions";
import { adminInput, adminLabel, btn } from "../../ui";

type Next = "CONFIRMED" | "PACKED" | "SHIPPED" | "DELIVERED" | "RETURN_REQUESTED" | "RETURNED";
const LABEL: Record<Next, string> = {
  CONFIRMED: "Mark confirmed", PACKED: "Mark packed", SHIPPED: "Mark shipped", DELIVERED: "Mark delivered",
  RETURN_REQUESTED: "Record return request", RETURNED: "Mark returned (restock)",
};

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        toast.success(r.message ?? "Done");
        router.refresh();
      } else toast.error(r.error);
    });
  return { pending, run };
}

export function StatusControls({ orderId, next, canCancel }: { orderId: string; next: Next[]; canCancel: boolean }) {
  const { pending, run } = useRun();
  const [shipOpen, setShipOpen] = useState(false);
  const [carrier, setCarrier] = useState("");
  const [tracking, setTracking] = useState("");
  const [url, setUrl] = useState("");
  const [notify, setNotify] = useState(true);
  const [cancelReason, setCancelReason] = useState("");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {next.map((to) =>
          to === "SHIPPED" ? (
            <button key={to} type="button" disabled={pending} onClick={() => setShipOpen((o) => !o)} className={btn.primary}>{LABEL[to]}…</button>
          ) : (
            <button key={to} type="button" disabled={pending} className={to === "RETURNED" ? btn.secondary : btn.primary}
              onClick={() => run(() => updateOrderStatus({ orderId, to, notify: true }))}>{LABEL[to]}</button>
          ),
        )}
        {next.length === 0 && <p className="text-sm text-ink-soft">No further status changes for this order.</p>}
      </div>

      {shipOpen && (
        <div className="grid gap-3 rounded-xl border border-forest/15 bg-cream/50 p-4 sm:grid-cols-2">
          <label><span className={adminLabel}>Courier</span><input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="e.g. Delhivery" className={adminInput} /></label>
          <label><span className={adminLabel}>Tracking number</span><input value={tracking} onChange={(e) => setTracking(e.target.value)} className={adminInput} /></label>
          <label className="sm:col-span-2"><span className={adminLabel}>Tracking link (optional)</span><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className={adminInput} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-4 w-4 accent-forest" /> Email the customer</label>
          <button type="button" disabled={pending} className={btn.primary}
            onClick={() => run(() => updateOrderStatus({ orderId, to: "SHIPPED", carrier, trackingNumber: tracking, trackingUrl: url, notify }))}>Confirm shipped</button>
        </div>
      )}

      {canCancel && (
        <details className="rounded-xl border border-chilli/20 p-4">
          <summary className="cursor-pointer text-sm font-bold text-chilli">Cancel this order</summary>
          <p className="mt-2 text-xs text-ink-soft">Stock goes back into inventory. If the customer paid, a full refund is queued for you to send.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Reason (shown to the customer)" aria-label="Cancellation reason" className={`${adminInput} max-w-sm`} />
            <button type="button" disabled={pending} className={btn.danger} onClick={() => { if (confirm("Cancel this order?")) run(() => adminCancelOrder(orderId, cancelReason)); }}>Cancel order</button>
          </div>
        </details>
      )}
    </div>
  );
}

export function RefundButton({ refundId, failed }: { refundId: string; failed: boolean }) {
  const { pending, run } = useRun();
  return (
    <button type="button" disabled={pending} className={btn.primary}
      onClick={() => { if (confirm("Send this refund to the customer's original payment method?")) run(() => (failed ? adminRetryRefund(refundId) : adminProcessRefund(refundId))); }}>
      {pending ? "Sending…" : failed ? "Retry refund" : "Send refund"}
    </button>
  );
}

export function NoteForm({ orderId }: { orderId: string }) {
  const { pending, run } = useRun();
  const [note, setNote] = useState("");
  return (
    <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await adminAddNote(orderId, note); if (r.ok) setNote(""); return r; }); }}>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add an internal note" aria-label="Internal note" className={adminInput} />
      <button disabled={pending || !note.trim()} className={btn.secondary}>Add</button>
    </form>
  );
}
