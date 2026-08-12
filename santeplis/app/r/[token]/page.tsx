import { redirect } from "next/navigation";
import { getCurrentUser, assertPatientAccess } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { getVitalsSeries, getMedicationAdherence } from "@/lib/reports";
import { logAudit } from "@/lib/audit";
import VitalsChart from "@/components/VitalsChart";

// Reads live DB data on every visit (and every report link is single-use-ish/expiring) — never
// statically prerendered, which also avoids Netlify Blobs being unavailable during the build step.
export const dynamic = "force-dynamic";

export default async function SecureReportPage({ params }: { params: { token: string } }) {
  const db = await readDb();
  const report = db.reports.find((r) => r.token === params.token);

  if (!report) {
    return <ErrorState message="Ce lien de rapport n'est pas valide." />;
  }
  if (new Date(report.tokenExpiresAt) < new Date()) {
    return <ErrorState message="Ce lien de rapport a expiré. Veuillez vous connecter pour voir le rapport le plus récent." />;
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?returnTo=/r/${params.token}`);
  }
  const hasAccess = await assertPatientAccess(user.id, user.role, report.patientId);
  if (!hasAccess) {
    return <ErrorState message="Votre compte n'est pas autorisé à consulter ce rapport." />;
  }

  const patient = db.patients.find((p) => p.id === report.patientId)!;
  const photos = db.photos.filter(
    (p) =>
      p.patientId === patient.id &&
      new Date(p.createdAt) >= new Date(report.periodStart) &&
      new Date(p.createdAt) <= new Date(report.periodEnd)
  );
  const adherence = await getMedicationAdherence(patient.id, 14);
  const vitals = await getVitalsSeries(patient.id, 21);

  await logAudit(user.id, user.name, "VIEW_SECURE_REPORT", "Report", report.id);

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-6">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-gray-200 p-8">
        <div className="flex items-center gap-2 mb-6">
          <div className="h-9 w-9 rounded-xl bg-brand-500 flex items-center justify-center text-white font-bold text-sm">
            S+
          </div>
          <div className="font-semibold">Rapport de soins Santeplis</div>
        </div>

        <h1 className="text-xl font-semibold">{patient.fullName}</h1>
        <p className="text-sm text-gray-500 mt-1">
          Période de soins : du {new Date(report.periodStart).toLocaleDateString("fr-FR")} au{" "}
          {new Date(report.periodEnd).toLocaleDateString("fr-FR")}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-5">
          <div className="rounded-lg bg-gray-50 p-3">
            <div className="text-sm font-semibold">{adherence}%</div>
            <div className="text-[11px] text-gray-500">Observance du traitement</div>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <div className="text-sm font-semibold">{patient.town}</div>
            <div className="text-[11px] text-gray-500">Lieu des visites</div>
          </div>
        </div>

        <div className="mt-6">
          <h2 className="text-sm font-semibold mb-2">Évolution des signes vitaux</h2>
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

        <div className="mt-6">
          <h2 className="text-sm font-semibold mb-2">Résumé de l'infirmière</h2>
          <p className="text-sm text-gray-700">{report.narrative}</p>
        </div>

        {photos.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold mb-2">Photos</h2>
            <div className="flex gap-2 flex-wrap">
              {photos.map((ph) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={ph.id} src={ph.url} alt={ph.caption || ""} className="h-24 w-24 object-cover rounded-lg border" />
              ))}
            </div>
          </div>
        )}

        <p className="mt-8 text-[11px] text-gray-400">
          Ce lien est propre à votre compte, expire le {new Date(report.tokenExpiresAt).toLocaleDateString("fr-FR")},
          et chaque consultation est enregistrée dans le journal d'audit de Santeplis pour la sécurité de votre
          famille.
        </p>
      </div>
    </main>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <p className="text-sm text-gray-600 max-w-sm text-center">{message}</p>
    </main>
  );
}
