import Link from "next/link";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";
import { getVitalsSeries, getMedicationAdherence } from "@/lib/reports";
import { sendMessage, addMedication, setPatientServicePlan, requestHospitalAdmission } from "@/lib/actions";
import { getChecklistSummary } from "@/lib/checklist";
import { PLAN_LABELS, PLAN_PRICING, HOSPITAL_PARTNER_NAME } from "@/lib/servicePlans";
import VitalsChart from "@/components/VitalsChart";

export default async function PatientDetailPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  const db = await readDb();
  const patient = db.patients.find((p) => p.id === params.id);
  if (!patient) notFound();

  const visits = db.visits
    .filter((v) => v.patientId === patient.id)
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  const links = db.familyLinks.filter((f) => f.patientId === patient.id);
  const familyUsers = links.map((l) => db.users.find((u) => u.id === l.userId)!).filter(Boolean);
  const meds = db.medicationSchedules.filter((m) => m.patientId === patient.id);
  const assignedNurse = db.users.find((u) => u.id === patient.nurseId);
  const caregiverProfile = db.caregiverProfiles.find((c) => c.userId === patient.nurseId);
  const assigningAdvisor = patient.assignedByAdvisorId
    ? db.users.find((u) => u.id === patient.assignedByAdvisorId)
    : undefined;
  const messages = db.messages
    .filter((m) => m.patientId === patient.id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const adherence = await getMedicationAdherence(patient.id);
  const vitals = await getVitalsSeries(patient.id);
  const supplyUsages = db.supplyUsages
    .filter((s) => s.patientId === patient.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const unbilledSupplyTotal = supplyUsages.filter((s) => !s.billed).reduce((sum, s) => sum + s.totalCost, 0);
  const admissionRequests = db.hospitalAdmissionRequests
    .filter((r) => r.patientId === patient.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <main className="p-4 sm:p-8 max-w-5xl">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-semibold">{patient.fullName}</h1>
            <span
              className={`text-xs font-medium rounded-full px-2 py-1 ${
                patient.servicePlan === "PLATINUM" ? "bg-purple-50 text-purple-700" : "bg-amber-50 text-amber-700"
              }`}
            >
              {PLAN_LABELS[patient.servicePlan]}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {patient.conditions} · {patient.town} · Né(e) le {new Date(patient.dob).toLocaleDateString("fr-FR")}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Famille : {familyUsers.map((u) => `${u.name} (${links.find((l) => l.userId === u.id)?.country})`).join(", ")}
          </p>
          {patient.cin && (
            <p className="text-xs text-gray-400 mt-0.5">CIN : {patient.cin}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Link
            href={`/nurse/reports/${patient.id}`}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Rapports
          </Link>
          {user?.role === "OWNER" && (
            <Link
              href={`/nurse/patients/${patient.id}/billing`}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-50"
            >
              Facturation
            </Link>
          )}
          <Link
            href={`/nurse/calendar?patient=${patient.id}`}
            className="rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600"
          >
            Planifier des visites
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4 mt-6">
        <MiniStat label="Observance des médicaments (14 j)" value={`${adherence}%`} />
        <MiniStat label="Frais mensuels" value={`${patient.monthlyFee} ${patient.currency}`} />
        <MiniStat label="Contact d'urgence" value={`${patient.emergencyContact}`} sub={patient.emergencyPhone} />
      </div>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold text-sm">Forfait de soins</h2>
          <Link href="/services" target="_blank" className="text-xs text-brand-700 hover:underline">
            Comparer les forfaits
          </Link>
        </div>
        <p className="text-sm text-gray-600">
          {PLAN_LABELS[patient.servicePlan]} — {PLAN_PRICING[patient.servicePlan]} $/mois
          {patient.planAssignedAt &&
            ` · attribué le ${new Date(patient.planAssignedAt).toLocaleDateString("fr-FR")}`}
        </p>

        {user?.role === "OWNER" && (
          <form action={setPatientServicePlan} className="mt-3 flex flex-wrap items-center gap-2">
            <input type="hidden" name="patientId" value={patient.id} />
            <select
              name="servicePlan"
              defaultValue={patient.servicePlan}
              className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
            >
              <option value="GOLD">{PLAN_LABELS.GOLD} — {PLAN_PRICING.GOLD} $/mois</option>
              <option value="PLATINUM">{PLAN_LABELS.PLATINUM} — {PLAN_PRICING.PLATINUM} $/mois</option>
            </select>
            <button className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium hover:bg-gray-50">
              Mettre à jour le forfait
            </button>
          </form>
        )}

        {patient.servicePlan === "PLATINUM" && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <h3 className="text-sm font-medium text-gray-700 mb-1">Demande d'admission accélérée — {HOSPITAL_PARTNER_NAME}</h3>
            <p className="text-xs text-gray-400 mb-2">
              À utiliser si l'état du patient dépasse ce qui peut être géré à domicile — la conseillère et la
              famille sont notifiées immédiatement. Les fournitures Santeplis utilisées pour stabiliser le
              patient avant l'admission sont gratuites ; les frais hospitaliers une fois admis demeurent à la
              charge de la famille.
            </p>
            {(user?.role === "NURSE" || user?.role === "OWNER") && (
              <form action={requestHospitalAdmission} className="flex flex-wrap gap-2 mb-3">
                <input type="hidden" name="patientId" value={patient.id} />
                <input
                  name="reason"
                  placeholder="Motif de l'admission demandée…"
                  className="flex-1 min-w-[220px] rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                  required
                />
                <button className="rounded-lg bg-purple-600 text-white px-3 py-1.5 text-xs font-medium hover:bg-purple-700">
                  Demander l'admission
                </button>
              </form>
            )}
            <ul className="text-sm divide-y">
              {admissionRequests.map((r) => {
                const requester = db.users.find((u) => u.id === r.requestedByUserId);
                return (
                  <li key={r.id} className="py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-gray-500">
                        {new Date(r.createdAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })} ·
                        demandé par {requester?.name || "—"}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          r.status === "ADMITTED"
                            ? "bg-green-50 text-green-700"
                            : r.status === "CANCELLED"
                            ? "bg-gray-100 text-gray-500"
                            : "bg-purple-50 text-purple-700"
                        }`}
                      >
                        {r.status === "ADMITTED"
                          ? "Admis"
                          : r.status === "CANCELLED"
                          ? "Annulée"
                          : r.status === "HOSPITAL_NOTIFIED"
                          ? "Hôpital notifié"
                          : "Demandée"}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-0.5">{r.reason}</p>
                  </li>
                );
              })}
              {!admissionRequests.length && (
                <li className="py-2 text-xs text-gray-400">Aucune demande d'admission pour ce patient.</li>
              )}
            </ul>
          </div>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold text-sm">Soignant assigné</h2>
          <Link href="/nurse/caregivers" className="text-xs text-brand-700 hover:underline">
            Gérer les soignants
          </Link>
        </div>
        {assignedNurse ? (
          <div className="flex items-center gap-3">
            {caregiverProfile && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={caregiverProfile.photoUrl} alt={assignedNurse.name} className="h-12 w-12 rounded-full object-cover" />
            )}
            <div>
              <div className="text-sm font-medium">{assignedNurse.name}</div>
              {caregiverProfile && <div className="text-xs text-gray-500">{caregiverProfile.credentialTitle} · N° {caregiverProfile.licenseNumber}</div>}
              {assigningAdvisor && patient.assignedAt && (
                <div className="text-xs text-gray-400">
                  Assigné par {assigningAdvisor.name} le {new Date(patient.assignedAt).toLocaleDateString("fr-FR")}
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-400">Aucun soignant assigné pour le moment.</p>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-2">Évolution des signes vitaux</h2>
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
            ...(patient.carePlan.trackWeight ? [{ key: "weight", color: "#2563eb", label: "Poids" }] : []),
          ]}
        />
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-semibold text-sm">Historique des visites</h2>
          <span className="text-xs text-gray-400">Liste de vérification et horodatage par visite</span>
        </div>
        <div className="divide-y">
          {visits.slice(0, 12).map((v) => {
            const note = db.visitNotes.find((n) => n.visitId === v.id);
            const summary = note ? getChecklistSummary(patient, note) : null;
            return (
              <Link
                key={v.id}
                href={`/nurse/visits/${v.id}`}
                className="flex items-center justify-between py-3 hover:bg-gray-50 -mx-2 px-2 rounded"
              >
                <div>
                  <div className="text-sm font-medium">
                    {new Date(v.scheduledAt).toLocaleDateString("fr-FR", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </div>
                  {note && (
                    <div className="text-xs text-gray-500 mt-0.5">
                      Liste {summary!.done}/{summary!.total} · enregistrée le{" "}
                      {new Date(note.recordedAt).toLocaleString("fr-FR", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </div>
                  )}
                  <div className="flex gap-2 mt-1">
                    {note?.abnormalFlag && (
                      <span className="text-xs text-red-600 bg-red-50 rounded-full px-2 py-0.5">
                        Signes vitaux anormaux
                      </span>
                    )}
                    {note?.referralNeeded && (
                      <span className="text-xs text-amber-700 bg-amber-50 rounded-full px-2 py-0.5">
                        Référence recommandée
                      </span>
                    )}
                  </div>
                </div>
                <StatusBadge status={v.status} />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Médicaments</h2>
        </div>
        <ul className="divide-y">
          {meds.map((m) => (
            <li key={m.id} className="py-2 text-sm flex justify-between">
              <span>
                {m.name} — {m.dosage} ({m.frequency})
              </span>
              {m.refillDate && (
                <span className="text-xs text-gray-500">
                  Renouvellement avant le {new Date(m.refillDate).toLocaleDateString("fr-FR")}
                </span>
              )}
            </li>
          ))}
        </ul>
        <form action={addMedication} className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
          <input type="hidden" name="patientId" value={patient.id} />
          <input name="name" placeholder="Médicament" required className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
          <input name="dosage" placeholder="Dosage" required className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
          <input name="frequency" placeholder="Fréquence" required className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
          <input name="refillDate" type="date" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
          <button className="col-span-2 sm:col-span-4 mt-1 rounded-lg border border-gray-300 py-1.5 text-sm font-medium hover:bg-gray-50">
            + Ajouter un médicament
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Fournitures Santeplis facturées</h2>
          {unbilledSupplyTotal > 0 && (
            <span className="text-xs text-amber-700 bg-amber-50 rounded-full px-2 py-1">
              {unbilledSupplyTotal.toFixed(2)} $ en attente de facturation
            </span>
          )}
        </div>
        <ul className="text-sm divide-y">
          {supplyUsages.map((s) => {
            const item = db.inventoryItems.find((i) => i.id === s.itemId);
            return (
              <li key={s.id} className="py-2 flex items-center justify-between">
                <span>
                  {item?.name || s.itemId} × {s.quantity}{" "}
                  <span className="text-xs text-gray-400">
                    ({new Date(s.createdAt).toLocaleDateString("fr-FR")})
                  </span>
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${s.billed ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                  {s.totalCost.toFixed(2)} $ · {s.billed ? "facturé" : "en attente"}
                </span>
              </li>
            );
          })}
          {!supplyUsages.length && <li className="py-2 text-gray-400">Aucune fourniture Santeplis facturée à ce patient.</li>}
        </ul>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-3">Message à la famille</h2>
        <div className="max-h-56 overflow-y-auto space-y-2 mb-3">
          {messages.map((m) => (
            <div key={m.id} className={`text-sm ${m.senderRole === "NURSE" ? "text-brand-700" : "text-gray-700"}`}>
              <span className="font-medium">{m.senderName} :</span> {m.body}
              <span className="text-xs text-gray-400 ml-2">{new Date(m.createdAt).toLocaleString("fr-FR")}</span>
            </div>
          ))}
          {!messages.length && <p className="text-sm text-gray-400">Aucun message pour l'instant.</p>}
        </div>
        <form action={sendMessage} className="flex gap-2">
          <input type="hidden" name="patientId" value={patient.id} />
          <input
            name="body"
            placeholder="Écrire un message…"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
            Envoyer
          </button>
        </form>
      </section>
    </main>
  );
}

function MiniStat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="text-lg font-semibold">{value}</div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
      {sub && <div className="text-xs text-gray-400">{sub}</div>}
    </div>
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
