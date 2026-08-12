import { readDb } from "@/lib/store";
import { createInvoice } from "@/lib/actions";

export default async function BillingPage() {
  const db = await readDb();
  const invoices = db.invoices.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const totalPaid = invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.total, 0);
  const totalPending = invoices.filter((i) => i.status !== "PAID").reduce((s, i) => s + i.total, 0);

  return (
    <main className="p-4 sm:p-8 max-w-4xl">
      <h1 className="text-2xl font-semibold">Facturation</h1>
      <div className="grid grid-cols-2 gap-4 mt-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="text-2xl font-semibold">{totalPaid.toFixed(0)} $</div>
          <div className="text-xs text-gray-500 mt-1">Perçu</div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="text-2xl font-semibold">{totalPending.toFixed(0)} $</div>
          <div className="text-xs text-gray-500 mt-1">En attente</div>
        </div>
      </div>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-3">Créer une facture</h2>
        <form action={createInvoice} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select name="patientId" className="rounded-lg border border-gray-300 px-2 py-2 text-sm">
              {db.patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName}
                </option>
              ))}
            </select>
            <input name="periodLabel" placeholder="Période (ex. Août 2026)" required className="rounded-lg border border-gray-300 px-2 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input name="baseFee" type="number" placeholder="Frais mensuel de base" defaultValue={55} className="rounded-lg border border-gray-300 px-2 py-2 text-sm" />
            <input name="dueDate" type="date" required className="rounded-lg border border-gray-300 px-2 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input name="itemLabel" placeholder="Article fourni (facultatif)" className="rounded-lg border border-gray-300 px-2 py-2 text-sm" />
            <input name="itemAmount" type="number" placeholder="Montant" className="rounded-lg border border-gray-300 px-2 py-2 text-sm" />
          </div>
          <button className="w-full rounded-lg bg-brand-500 py-2 text-sm font-medium text-white hover:bg-brand-600">
            Créer la facture
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white divide-y">
        {invoices.map((inv) => {
          const patient = db.patients.find((p) => p.id === inv.patientId);
          return (
            <div key={inv.id} className="p-4 flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">
                  {patient?.fullName} — {inv.periodLabel}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  Base {inv.baseFee} $ {inv.supplyItems.length > 0 && `+ ${inv.supplyItems.map((i) => `${i.label} ${i.amount} $`).join(", ")}`}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold">{inv.total.toFixed(2)} $</div>
                <StatusBadge status={inv.status} />
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}

const STATUS_LABELS: Record<string, string> = {
  PAID: "Payée",
  PENDING: "En attente",
  OVERDUE: "En retard",
};

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PAID: "bg-green-50 text-green-700",
    PENDING: "bg-amber-50 text-amber-700",
    OVERDUE: "bg-red-50 text-red-700",
  };
  return <span className={`text-xs px-2 py-1 rounded-full ${styles[status]}`}>{STATUS_LABELS[status] || status}</span>;
}
