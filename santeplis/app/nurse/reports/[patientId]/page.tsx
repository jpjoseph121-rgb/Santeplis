import { notFound } from "next/navigation";
import { readDb } from "@/lib/store";
import { generateReport, sendReportByEmail, sendReportByWhatsApp } from "@/lib/actions";
import { getVitalsSeries } from "@/lib/reports";
import VitalsChart from "@/components/VitalsChart";

export default async function PatientReportsPage({ params }: { params: { patientId: string } }) {
  const db = await readDb();
  const patient = db.patients.find((p) => p.id === params.patientId);
  if (!patient) notFound();

  const reports = db.reports
    .filter((r) => r.patientId === patient.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const links = db.familyLinks.filter((f) => f.patientId === patient.id);
  const familyContacts = links
    .map((l) => db.users.find((u) => u.id === l.userId))
    .filter(Boolean)
    .map((u) => `${u!.name} (${u!.email}${u!.phone ? " · " + u!.phone : ""})`);
  const emailLog = db.emailLog.filter((e) => e.patientId === patient.id).slice(0, 5);
  const whatsappLog = db.whatsappLog.filter((w) => w.patientId === patient.id).slice(0, 5);
  const vitals = await getVitalsSeries(patient.id, 14);

  return (
    <main className="p-4 sm:p-8 max-w-3xl">
      <h1 className="text-2xl font-semibold">Rapports bihebdomadaires — {patient.fullName}</h1>
      <p className="text-sm text-gray-500 mt-1">
        Les rapports sont envoyés à : {familyContacts.join(", ") || "aucune famille liée pour le moment"}
      </p>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-sm">Générer le rapport de cette période</h2>
          <form action={generateReport}>
            <input type="hidden" name="patientId" value={patient.id} />
            <button className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
              Générer le rapport (14 derniers jours)
            </button>
          </form>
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
      </section>

      <section className="mt-6 space-y-4">
        {reports.map((r) => (
          <div key={r.id} className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium">
                {new Date(r.periodStart).toLocaleDateString("fr-FR")} – {new Date(r.periodEnd).toLocaleDateString("fr-FR")}
              </div>
              <div className="flex items-center gap-2">
                {r.sentAt ? (
                  <span className="text-xs text-green-700 bg-green-50 rounded-full px-2 py-1">
                    Courriel envoyé le {new Date(r.sentAt).toLocaleDateString("fr-FR")}
                  </span>
                ) : (
                  <form action={sendReportByEmail}>
                    <input type="hidden" name="reportId" value={r.id} />
                    <button className="text-xs rounded-lg bg-green-600 text-white px-3 py-1.5 font-medium hover:bg-green-700">
                      Envoyer par courriel
                    </button>
                  </form>
                )}
                {r.whatsappSentAt ? (
                  <span className="text-xs text-emerald-700 bg-emerald-50 rounded-full px-2 py-1">
                    WhatsApp envoyé le {new Date(r.whatsappSentAt).toLocaleDateString("fr-FR")}
                  </span>
                ) : (
                  <form action={sendReportByWhatsApp}>
                    <input type="hidden" name="reportId" value={r.id} />
                    <button className="text-xs rounded-lg bg-emerald-600 text-white px-3 py-1.5 font-medium hover:bg-emerald-700">
                      Envoyer par WhatsApp
                    </button>
                  </form>
                )}
              </div>
            </div>
            <p className="text-sm text-gray-700 mt-2">{r.narrative}</p>
            <a
              href={`/r/${r.token}`}
              target="_blank"
              className="text-xs text-brand-600 hover:underline mt-2 inline-block"
            >
              Aperçu de la vue famille sécurisée →
            </a>
          </div>
        ))}
        {!reports.length && <p className="text-sm text-gray-400">Aucun rapport généré pour le moment.</p>}
      </section>

      {emailLog.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-gray-500 mb-2">Journal d'envoi des courriels (démo)</h2>
          <div className="space-y-2">
            {emailLog.map((e) => (
              <div key={e.id} className="rounded-lg bg-gray-100 p-3 text-xs text-gray-600">
                <div className="font-medium">
                  À {e.toName} ({e.toEmail}) · {new Date(e.sentAt).toLocaleString("fr-FR")}
                </div>
                <div className="mt-1 font-medium">{e.subject}</div>
                <div className="mt-1 whitespace-pre-line">{e.body}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {whatsappLog.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-gray-500 mb-2">Journal d'envoi WhatsApp (démo)</h2>
          <div className="space-y-2">
            {whatsappLog.map((w) => (
              <div key={w.id} className="rounded-lg bg-emerald-50 p-3 text-xs text-gray-600">
                <div className="font-medium">
                  À {w.toName} ({w.toPhone}) · {new Date(w.sentAt).toLocaleString("fr-FR")}
                </div>
                <div className="mt-1 whitespace-pre-line">{w.message}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
