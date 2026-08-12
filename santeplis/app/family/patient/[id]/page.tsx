import { notFound, redirect } from "next/navigation";
import { getCurrentUser, assertPatientAccess } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { sendMessage } from "@/lib/actions";
import { logAudit } from "@/lib/audit";
import { PLAN_LABELS, PLAN_PRICING, HOSPITAL_PARTNER_NAME } from "@/lib/servicePlans";

export default async function FamilyPatientPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const hasAccess = await assertPatientAccess(user.id, user.role, params.id);
  if (!hasAccess) notFound();

  const db = await readDb();
  const patient = db.patients.find((p) => p.id === params.id);
  if (!patient) notFound();

  await logAudit(user.id, user.name, "VIEW_PATIENT_RECORD", "Patient", patient.id);

  const assignedNurse = db.users.find((u) => u.id === patient.nurseId);
  const caregiverProfile = db.caregiverProfiles.find((c) => c.userId === patient.nurseId);
  const advisor = caregiverProfile ? db.users.find((u) => u.id === caregiverProfile.verifiedByUserId) : undefined;

  const visits = db.visits
    .filter((v) => v.patientId === patient.id && v.status === "COMPLETED")
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  const photos = db.photos.filter((p) => p.patientId === patient.id).slice(0, 8);
  const messages = db.messages
    .filter((m) => m.patientId === patient.id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const admissionRequests = db.hospitalAdmissionRequests
    .filter((r) => r.patientId === patient.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <main className="p-4 sm:p-8 max-w-3xl">
      <div className="flex items-center gap-2 flex-wrap">
        <h1 className="text-2xl font-semibold">{patient.fullName}</h1>
        <span
          className={`text-xs font-medium rounded-full px-2 py-1 ${
            patient.servicePlan === "PLATINUM" ? "bg-purple-50 text-purple-700" : "bg-amber-50 text-amber-700"
          }`}
        >
          {PLAN_LABELS[patient.servicePlan]} — {PLAN_PRICING[patient.servicePlan]} $/mois
        </span>
      </div>
      <p className="text-sm text-gray-500 mt-1">
        {patient.conditions} · {patient.town} · Contact d'urgence : {patient.emergencyContact} ({patient.emergencyPhone})
      </p>

      {assignedNurse && (
        <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold text-sm mb-3">Votre soignant</h2>
          <div className="flex gap-4">
            {caregiverProfile && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={caregiverProfile.photoUrl}
                alt={assignedNurse.name}
                className="h-20 w-20 rounded-full object-cover border border-gray-200 shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="font-medium">{assignedNurse.name}</div>
              {caregiverProfile && (
                <>
                  <div className="text-sm text-gray-600">{caregiverProfile.credentialTitle}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    Diplômé(e) de {caregiverProfile.school}, promotion {caregiverProfile.graduationYear}
                  </div>
                  <div className="text-xs text-gray-500">
                    {caregiverProfile.yearsExperience} ans d'expérience · Parle {caregiverProfile.languages.join(", ")}
                  </div>
                </>
              )}
            </div>
          </div>

          {caregiverProfile && (
            <>
              <p className="text-sm text-gray-600 mt-3">{caregiverProfile.bio}</p>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span className="text-xs text-gray-500 bg-gray-50 rounded-full px-2.5 py-1 border border-gray-200">
                  N° de licence professionnelle : {caregiverProfile.licenseNumber}
                </span>
                {advisor && (
                  <span className="text-xs text-brand-700 bg-brand-50 rounded-full px-2.5 py-1">
                    ✓ Identité et diplôme vérifiés par {advisor.name} (conseillère Santeplis) le{" "}
                    {new Date(caregiverProfile.verifiedAt).toLocaleDateString("fr-FR")}
                  </span>
                )}
              </div>
              <a
                href={caregiverProfile.diplomaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-3 text-sm rounded-lg border border-gray-300 px-3 py-1.5 font-medium hover:bg-gray-50"
              >
                Voir une copie du diplôme
              </a>
            </>
          )}
        </section>
      )}

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-3">Historique des visites</h2>
        <div className="divide-y">
          {visits.slice(0, 10).map((v) => {
            const note = db.visitNotes.find((n) => n.visitId === v.id);
            return (
              <div key={v.id} className="py-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{new Date(v.scheduledAt).toLocaleDateString("fr-FR")}</span>
                  {note?.abnormalFlag && (
                    <span className="text-xs text-red-600 bg-red-50 rounded-full px-2 py-0.5">Alerte enregistrée</span>
                  )}
                </div>
                {note?.narrative && <p className="text-gray-600 mt-1">{note.narrative}</p>}
              </div>
            );
          })}
          {!visits.length && <p className="text-sm text-gray-400 py-3">Aucune visite effectuée pour le moment.</p>}
        </div>
      </section>

      {photos.length > 0 && (
        <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold text-sm mb-3">Photos</h2>
          <div className="flex gap-2 flex-wrap">
            {photos.map((ph) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={ph.id} src={ph.url} alt={ph.caption || ""} className="h-24 w-24 object-cover rounded-lg border" />
            ))}
          </div>
        </section>
      )}

      {patient.servicePlan === "PLATINUM" && admissionRequests.length > 0 && (
        <section className="mt-6 rounded-xl border border-purple-200 bg-purple-50/40 p-5">
          <h2 className="font-semibold text-sm mb-1">Admissions accélérées — {HOSPITAL_PARTNER_NAME}</h2>
          <p className="text-xs text-gray-500 mb-2">
            Votre forfait Platine inclut un accès prioritaire à l'hôpital partenaire. Voici l'historique des
            demandes faites pour {patient.fullName}.
          </p>
          <p className="text-xs text-purple-700 bg-purple-100/60 rounded-lg px-3 py-2 mb-3">
            Les fournitures Santeplis utilisées pour stabiliser {patient.fullName} avant l'admission sont
            gratuites. Les frais facturés par l'hôpital une fois admis demeurent à votre charge.
          </p>
          <ul className="text-sm divide-y divide-purple-100">
            {admissionRequests.map((r) => (
              <li key={r.id} className="py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-gray-500">
                    {new Date(r.createdAt).toLocaleDateString("fr-FR")}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                    {r.status === "ADMITTED" ? "Admis" : r.status === "CANCELLED" ? "Annulée" : "En cours"}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-0.5">{r.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-3">Message à l'infirmière</h2>
        <div className="max-h-56 overflow-y-auto space-y-2 mb-3">
          {messages.map((m) => (
            <div key={m.id} className={`text-sm ${m.senderRole === "NURSE" ? "text-brand-700" : "text-gray-700"}`}>
              <span className="font-medium">{m.senderName} :</span> {m.body}
            </div>
          ))}
          {!messages.length && <p className="text-sm text-gray-400">Aucun message pour l'instant.</p>}
        </div>
        <form action={sendMessage} className="flex gap-2">
          <input type="hidden" name="patientId" value={patient.id} />
          <input name="body" placeholder="Écrire un message…" className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          <button className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
            Envoyer
          </button>
        </form>
      </section>
    </main>
  );
}
