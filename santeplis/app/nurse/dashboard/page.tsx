import Link from "next/link";
import { readDb } from "@/lib/store";

export default async function NurseDashboard() {
  const db = await readDb();
  const activePatients = db.patients.filter((p) => p.active);
  const now = new Date();
  const todayStr = now.toDateString();
  const todaysVisits = db.visits.filter(
    (v) => new Date(v.scheduledAt).toDateString() === todayStr && v.status !== "MISSED"
  );
  const upcoming = db.visits
    .filter((v) => v.status === "SCHEDULED" && new Date(v.scheduledAt) >= now)
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 6);

  const abnormalNotes = db.visitNotes.filter((n) => n.abnormalFlag);
  const recentAbnormal = abnormalNotes
    .map((n) => ({ note: n, visit: db.visits.find((v) => v.id === n.visitId) }))
    .filter((x) => x.visit)
    .sort((a, b) => new Date(b.visit!.scheduledAt).getTime() - new Date(a.visit!.scheduledAt).getTime())
    .slice(0, 3);

  const pendingInvoices = db.invoices.filter((i) => i.status !== "PAID");
  const revenueThisMonthPaid = db.invoices
    .filter((i) => i.status === "PAID")
    .reduce((s, i) => s + i.total, 0);

  const compliance = (() => {
    const completedOrMissed = db.visits.filter((v) => v.status === "COMPLETED" || v.status === "MISSED");
    if (!completedOrMissed.length) return 100;
    const completed = completedOrMissed.filter((v) => v.status === "COMPLETED").length;
    return Math.round((completed / completedOrMissed.length) * 100);
  })();

  return (
    <main className="p-4 sm:p-8 max-w-6xl">
      <h1 className="text-2xl font-semibold">Bonjour, bon retour</h1>
      <p className="text-gray-500 text-sm mt-1">Voici ce qui se passe dans votre pratique.</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <StatCard label="Patients actifs" value={activePatients.length} />
        <StatCard label="Visites aujourd'hui" value={todaysVisits.length} />
        <StatCard label="Taux de visites effectuées" value={`${compliance}%`} />
        <StatCard label="Revenus perçus à ce jour" value={`${revenueThisMonthPaid.toFixed(0)} $`} />
      </div>

      {recentAbnormal.length > 0 && (
        <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4">
          <h2 className="text-sm font-semibold text-red-700">Signes vitaux anormaux — escalade</h2>
          <ul className="mt-2 space-y-2">
            {recentAbnormal.map(({ note, visit }) => {
              const patient = db.patients.find((p) => p.id === visit!.patientId);
              return (
                <li key={note.id} className="text-sm text-red-800">
                  <span className="font-medium">{patient?.fullName}</span> —{" "}
                  {new Date(visit!.scheduledAt).toLocaleDateString("fr-FR")} : {note.abnormalDetail}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm">Prochaines visites</h2>
            <Link href="/nurse/calendar" className="text-xs text-brand-600 hover:underline">
              Voir le calendrier
            </Link>
          </div>
          <ul className="mt-3 space-y-2">
            {upcoming.map((v) => {
              const patient = db.patients.find((p) => p.id === v.patientId);
              return (
                <li key={v.id} className="flex items-center justify-between text-sm">
                  <span>{patient?.fullName}</span>
                  <span className="text-gray-500">
                    {new Date(v.scheduledAt).toLocaleString("fr-FR", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </li>
              );
            })}
            {!upcoming.length && <li className="text-sm text-gray-400">Aucune visite à venir programmée.</li>}
          </ul>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm">Factures en attente</h2>
            <Link href="/nurse/billing" className="text-xs text-brand-600 hover:underline">
              Voir la facturation
            </Link>
          </div>
          <ul className="mt-3 space-y-2">
            {pendingInvoices.slice(0, 6).map((inv) => {
              const patient = db.patients.find((p) => p.id === inv.patientId);
              return (
                <li key={inv.id} className="flex items-center justify-between text-sm">
                  <span>
                    {patient?.fullName} — {inv.periodLabel}
                  </span>
                  <span className="font-medium">{inv.total.toFixed(2)} $</span>
                </li>
              );
            })}
            {!pendingInvoices.length && <li className="text-sm text-gray-400">Toutes les factures sont payées. Bravo.</li>}
          </ul>
        </section>
      </div>
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="text-2xl font-semibold">{value}</div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  );
}
