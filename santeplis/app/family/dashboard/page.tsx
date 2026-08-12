import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { getVitalsSeries, getMedicationAdherence } from "@/lib/reports";
import VitalsChart from "@/components/VitalsChart";

export default async function FamilyDashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const db = await readDb();
  const links = db.familyLinks.filter((f) => f.userId === user.id);
  const patients = links.map((l) => db.patients.find((p) => p.id === l.patientId)!).filter(Boolean);

  // Precompute each patient's async data (adherence/vitals) before rendering — a .map() callback
  // used directly in JSX can't be async, so every patient's data is resolved up front instead.
  const patientCards = await Promise.all(
    patients.map(async (patient) => {
      const nextVisit = db.visits
        .filter((v) => v.patientId === patient.id && v.status === "SCHEDULED")
        .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())[0];
      const latestReport = db.reports
        .filter((r) => r.patientId === patient.id && r.sentAt)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      const balance = db.invoices
        .filter((i) => i.patientId === patient.id && i.status !== "PAID")
        .reduce((s, i) => s + i.total, 0);
      const adherence = await getMedicationAdherence(patient.id);
      const vitals = await getVitalsSeries(patient.id, 28);
      return { patient, nextVisit, latestReport, balance, adherence, vitals };
    })
  );

  return (
    <main className="p-4 sm:p-8 max-w-4xl">
      <h1 className="text-2xl font-semibold">Bienvenue, {user.name.split(" ")[0]}</h1>
      <p className="text-sm text-gray-500 mt-1">Voici comment se porte votre proche.</p>

      <div className="mt-6 space-y-8">
        {patientCards.map(({ patient, nextVisit, latestReport, balance, adherence, vitals }) => {
          return (
            <section key={patient.id} className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">{patient.fullName}</h2>
                  <p className="text-xs text-gray-500 mt-0.5">{patient.conditions}</p>
                </div>
                <Link href={`/family/patient/${patient.id}`} className="text-sm text-brand-600 hover:underline">
                  Détails complets →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                <MiniStat
                  label="Prochaine visite"
                  value={nextVisit ? new Date(nextVisit.scheduledAt).toLocaleDateString("fr-FR") : "—"}
                />
                <MiniStat label="Observance du traitement" value={`${adherence}%`} />
                <MiniStat label="Solde dû" value={`${balance.toFixed(2)} $`} />
              </div>

              <div className="mt-4">
                <VitalsChart
                  data={vitals}
                  lines={[
                    ...(patient.carePlan.trackBP
                      ? [
                          { key: "systolic", color: "#0f9d68", label: "Systolique" },
                          { key: "diastolic", color: "#7dd3ac", label: "Diastolique" },
                        ]
                      : []),
                    ...(patient.carePlan.trackGlucose ? [{ key: "glucose", color: "#d97706", label: "Glycémie" }] : []),
                  ]}
                />
              </div>

              {latestReport && (
                <div className="mt-4 rounded-lg bg-brand-50 border border-brand-100 p-3 text-sm">
                  <span className="font-medium">Dernier rapport :</span> {latestReport.narrative}
                  <div className="mt-1 text-xs text-gray-500">
                    Période du {new Date(latestReport.periodStart).toLocaleDateString("fr-FR")} au{" "}
                    {new Date(latestReport.periodEnd).toLocaleDateString("fr-FR")}
                  </div>
                </div>
              )}
            </section>
          );
        })}
        {!patientCards.length && <p className="text-sm text-gray-400">Aucun patient n'est encore lié à votre compte.</p>}
      </div>
    </main>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-gray-50 p-3">
      <div className="text-sm font-semibold">{value}</div>
      <div className="text-[11px] text-gray-500 mt-0.5">{label}</div>
    </div>
  );
}
