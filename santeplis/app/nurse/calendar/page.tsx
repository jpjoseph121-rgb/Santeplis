import Link from "next/link";
import { readDb } from "@/lib/store";
import { scheduleVisits, markVisitStatus } from "@/lib/actions";

const DOW = [
  { v: 0, label: "Dim" },
  { v: 1, label: "Lun" },
  { v: 2, label: "Mar" },
  { v: 3, label: "Mer" },
  { v: 4, label: "Jeu" },
  { v: 5, label: "Ven" },
  { v: 6, label: "Sam" },
];

export default async function CalendarPage({ searchParams }: { searchParams: { patient?: string } }) {
  const db = await readDb();
  const now = new Date();
  const upcoming = db.visits
    .filter((v) => new Date(v.scheduledAt) >= new Date(now.toDateString()) || v.status === "SCHEDULED")
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 40);

  const byDate: Record<string, typeof upcoming> = {};
  for (const v of upcoming) {
    const key = new Date(v.scheduledAt).toLocaleDateString("fr-FR", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
    (byDate[key] ||= []).push(v);
  }

  return (
    <main className="p-4 sm:p-8 max-w-4xl">
      <h1 className="text-2xl font-semibold">Calendrier</h1>
      <p className="text-sm text-gray-500 mt-1">Organisez vos visites bihebdomadaires et suivez leur réalisation.</p>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-3">Planifier des visites récurrentes</h2>
        <form action={scheduleVisits} className="grid grid-cols-2 md:grid-cols-4 gap-3 items-end">
          <div className="col-span-2">
            <label className="block text-xs font-medium text-gray-600 mb-1">Patient</label>
            <select name="patientId" defaultValue={searchParams.patient} className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm">
              {db.patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">À partir du</label>
            <input type="date" name="startDate" required defaultValue={new Date().toISOString().slice(0, 10)} className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Pendant combien de semaines</label>
            <input type="number" name="weeks" defaultValue={4} min={1} max={12} className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm" />
          </div>
          <div className="col-span-2 md:col-span-4">
            <label className="block text-xs font-medium text-gray-600 mb-1">Jours de visite</label>
            <div className="flex gap-3 flex-wrap text-sm">
              {DOW.map((d) => (
                <label key={d.v} className="flex items-center gap-1">
                  <input type="checkbox" name="daysOfWeek" value={d.v} defaultChecked={d.v === 2 || d.v === 5} />
                  {d.label}
                </label>
              ))}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">
              Le Forfait Or est limité à deux visites par semaine. Le Forfait Platine permet une fréquence plus
              élevée si l'état du patient le justifie.
            </p>
          </div>
          <button className="col-span-2 md:col-span-4 rounded-lg bg-brand-500 py-2 text-sm font-medium text-white hover:bg-brand-600">
            Ajouter au calendrier
          </button>
        </form>
      </section>

      <section className="mt-6 space-y-4">
        {Object.entries(byDate).map(([date, items]) => (
          <div key={date} className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="text-sm font-semibold mb-2">{date}</div>
            <div className="space-y-2">
              {items.map((v) => {
                const patient = db.patients.find((p) => p.id === v.patientId);
                return (
                  <div key={v.id} className="flex items-center justify-between text-sm">
                    <div>
                      <Link href={`/nurse/visits/${v.id}`} className="font-medium hover:underline">
                        {patient?.fullName}
                      </Link>
                      <span className="text-gray-500 ml-2">
                        {new Date(v.scheduledAt).toLocaleTimeString("fr-FR", { hour: "numeric", minute: "2-digit" })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={v.status} />
                      {v.status === "SCHEDULED" && (
                        <form action={markVisitStatus}>
                          <input type="hidden" name="visitId" value={v.id} />
                          <input type="hidden" name="status" value="MISSED" />
                          <button className="text-xs text-gray-400 hover:text-red-600">Marquer comme manquée</button>
                        </form>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {!upcoming.length && <p className="text-sm text-gray-400">Aucune visite programmée.</p>}
      </section>
    </main>
  );
}

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Programmée",
  COMPLETED: "Effectuée",
  MISSED: "Manquée",
  RESCHEDULED: "Reprogrammée",
};

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    SCHEDULED: "bg-blue-50 text-blue-700",
    COMPLETED: "bg-green-50 text-green-700",
    MISSED: "bg-red-50 text-red-700",
    RESCHEDULED: "bg-amber-50 text-amber-700",
  };
  return <span className={`text-xs px-2 py-1 rounded-full ${styles[status]}`}>{STATUS_LABELS[status] || status}</span>;
}
