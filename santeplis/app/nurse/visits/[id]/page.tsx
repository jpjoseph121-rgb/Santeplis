import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { saveVisitNote } from "@/lib/actions";
import { recordSupplyUsage } from "@/lib/inventoryActions";
import { MED_CHECK_ITEMS, FOLLOWUP_ITEMS, getChecklistSummary } from "@/lib/checklist";

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Programmée",
  COMPLETED: "Effectuée",
  MISSED: "Manquée",
  RESCHEDULED: "Reprogrammée",
};

export default async function VisitPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  const db = await readDb();
  const visit = db.visits.find((v) => v.id === params.id);
  if (!visit) notFound();
  const patient = db.patients.find((p) => p.id === visit.patientId)!;
  const note = db.visitNotes.find((n) => n.visitId === visit.id);
  const meds = db.medicationSchedules.filter((m) => m.patientId === patient.id);
  const photos = db.photos.filter((p) => p.visitId === visit.id);
  const summary = note ? getChecklistSummary(patient, note) : null;

  const supplyUsages = db.supplyUsages.filter((s) => s.visitId === visit.id);
  const canRecordSupplies = !!user && user.role === "NURSE" && user.id === visit.nurseId;
  const bagOptions = canRecordSupplies
    ? db.caregiverStock
        .filter((c) => c.nurseId === visit.nurseId && c.quantity > 0)
        .map((c) => ({ ...c, item: db.inventoryItems.find((i) => i.id === c.itemId) }))
        .filter((c) => c.item && !c.item.durable)
    : [];

  return (
    <main className="p-4 sm:p-8 max-w-3xl">
      <h1 className="text-2xl font-semibold">Visite — {patient.fullName}</h1>
      <p className="text-sm text-gray-500 mt-1">
        {new Date(visit.scheduledAt).toLocaleString("fr-FR", {
          weekday: "long",
          month: "long",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })}{" "}
        · Statut : {STATUS_LABELS[visit.status] || visit.status}
      </p>

      {note && (
        <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50 p-4 flex items-center justify-between text-sm">
          <div>
            <span className="font-medium text-brand-700">
              Liste de vérification complétée : {summary!.done}/{summary!.total} éléments
            </span>
            <span className="text-brand-600"> — enregistrée le {new Date(note.recordedAt).toLocaleString("fr-FR")}</span>
          </div>
          {note.referralNeeded && (
            <span className="text-xs bg-red-100 text-red-700 rounded-full px-2 py-1 font-medium">
              Référence recommandée
            </span>
          )}
        </div>
      )}
      {!note && (
        <p className="mt-4 text-xs text-gray-400">
          Cette visite n'a pas encore été enregistrée. L'enregistrement ci-dessous horodate la visite avec la
          date et l'heure exactes.
        </p>
      )}

      <form action={saveVisitNote} encType="multipart/form-data" className="mt-6 space-y-6">
        <input type="hidden" name="visitId" value={visit.id} />

        <Section title="Signes vitaux">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {patient.carePlan.trackBP && (
              <>
                <NumField label="Tension systolique" name="bpSystolic" defaultValue={note?.bpSystolic} />
                <NumField label="Tension diastolique" name="bpDiastolic" defaultValue={note?.bpDiastolic} />
              </>
            )}
            {patient.carePlan.trackGlucose && (
              <NumField label="Glycémie (mg/dL)" name="glucose" defaultValue={note?.glucose} />
            )}
            {patient.carePlan.trackWeight && <NumField label="Poids (kg)" name="weight" defaultValue={note?.weight} />}
            <NumField label="Température (°C)" name="temperature" step="0.1" defaultValue={note?.temperature} />
            <NumField label="Pouls (bpm)" name="pulse" defaultValue={note?.pulse} />
            <NumField label="Fréquence respiratoire (resp/min)" name="respiratoryRate" defaultValue={note?.respiratoryRate} />
            <NumField label="SpO2 (%)" name="spo2" defaultValue={note?.spo2} />
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Toute mesure hors des seuils du plan de soins de ce patient ({patient.carePlan.bpSystolicMax}/
            {patient.carePlan.bpDiastolicMax} mmHg, glycémie {patient.carePlan.glucoseMin}-{patient.carePlan.glucoseMax}{" "}
            mg/dL) déclenchera automatiquement une alerte vers la famille et le contact d'urgence.
          </p>
        </Section>

        {patient.carePlan.trackWound && (
          <Section title="Soins de plaie">
            <textarea
              name="woundAssessment"
              defaultValue={note?.woundAssessment}
              rows={3}
              placeholder="Aspect de la plaie, écoulement, changement de pansement effectué…"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <div className="mt-3">
              <label className="block text-xs font-medium text-gray-600 mb-1">Photo(s) — évolution de la plaie</label>
              <input type="file" name="photos" accept="image/*" multiple className="text-sm" />
              <input
                name="photoCaption"
                placeholder="Légende (facultatif)"
                className="w-full mt-2 rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              {photos.length > 0 && (
                <div className="flex gap-2 mt-3 flex-wrap">
                  {photos.map((ph) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={ph.id} src={ph.url} alt={ph.caption || "photo de visite"} className="h-20 w-20 object-cover rounded-lg border" />
                  ))}
                </div>
              )}
            </div>
          </Section>
        )}

        <Section title="Liste de vérification — médicaments">
          <div className="space-y-2">
            {meds.map((m) => (
              <label key={m.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="medGiven"
                  value={m.name}
                  defaultChecked={note?.medicationsGiven.find((g) => g.name === m.name)?.given ?? true}
                />
                <input type="hidden" name="medName" value={m.name} />
                <input type="hidden" name="medDosage" value={m.dosage} />
                {m.name} — {m.dosage} ({m.frequency})
              </label>
            ))}
            {!meds.length && <p className="text-sm text-gray-400">Aucun médicament au dossier pour ce patient.</p>}
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
            {MED_CHECK_ITEMS.map((item) => (
              <Checkbox key={item.key} name={item.key} label={item.label} defaultChecked={note?.[item.key]} />
            ))}
          </div>
        </Section>

        <Section title="Liste de vérification — suivi et prévention">
          <div className="space-y-2">
            {FOLLOWUP_ITEMS.map((item) => (
              <Checkbox key={item.key} name={item.key} label={item.label} defaultChecked={note?.[item.key]} />
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100">
            <Checkbox name="referralNeeded" label="Référence à un médecin / une clinique recommandée" defaultChecked={note?.referralNeeded} />
            <textarea
              name="referralDetail"
              defaultValue={note?.referralDetail}
              rows={2}
              placeholder="Si référence, indiquer la raison et le lieu…"
              className="w-full mt-2 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </Section>

        <Section title="Évaluation">
          <div className="grid grid-cols-2 gap-3">
            <NumField label="Échelle de douleur (0-10)" name="painScale" defaultValue={note?.painScale} />
          </div>
          <textarea
            name="mobilityNotes"
            defaultValue={note?.mobilityNotes}
            rows={2}
            placeholder="Observation sur la mobilité / le risque de chute…"
            className="w-full mt-3 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <textarea
            name="moodNotes"
            defaultValue={note?.moodNotes}
            rows={2}
            placeholder="Humeur / état cognitif…"
            className="w-full mt-3 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <textarea
            name="narrative"
            defaultValue={note?.narrative}
            rows={3}
            placeholder="Résumé de l'infirmière pour cette visite… (peut être écrit en créole haïtien)"
            className="w-full mt-3 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </Section>

        <button className="w-full rounded-lg bg-brand-500 py-2.5 text-white font-medium hover:bg-brand-600">
          Enregistrer la liste de vérification et marquer comme effectuée
        </button>
        <p className="text-xs text-gray-400 text-center -mt-3">
          L'enregistrement inscrit la date et l'heure exactes de cette visite pour le dossier de l'administrateur.
        </p>
      </form>

      <Section title="Fournitures Santeplis utilisées (facturées au patient)">
        <p className="text-xs text-gray-400 mb-3">
          À utiliser seulement si le patient n'avait pas ses propres fournitures. La quantité est retirée de
          votre sac et le coût sera ajouté automatiquement à la prochaine facture de la famille.
        </p>
        <ul className="text-sm divide-y">
          {supplyUsages.map((s) => {
            const item = db.inventoryItems.find((i) => i.id === s.itemId);
            return (
              <li key={s.id} className="py-2 flex items-center justify-between">
                <span>
                  {item?.name || s.itemId} × {s.quantity}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${s.billed ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                  {s.totalCost.toFixed(2)} $ · {s.billed ? "facturé" : "en attente de facturation"}
                </span>
              </li>
            );
          })}
          {!supplyUsages.length && <li className="py-2 text-gray-400">Aucune fourniture Santeplis utilisée pour cette visite.</li>}
        </ul>

        {canRecordSupplies && (
          <form action={recordSupplyUsage} className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-3 gap-2">
            <input type="hidden" name="visitId" value={visit.id} />
            <select name="itemId" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm col-span-2 sm:col-span-1">
              {bagOptions.map((c) => (
                <option key={c.itemId} value={c.itemId}>
                  {c.item!.name} ({c.quantity} {c.item!.unit}(s) en sac)
                </option>
              ))}
            </select>
            <input type="number" name="quantity" min={1} defaultValue={1} className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
            <button className="rounded-lg border border-gray-300 py-1.5 text-sm font-medium hover:bg-gray-50">
              + Ajouter à la facture
            </button>
            {!bagOptions.length && (
              <p className="col-span-2 sm:col-span-3 text-xs text-gray-400">
                Votre sac ne contient aucune fourniture consommable en ce moment — voir l'entrepôt.
              </p>
            )}
          </form>
        )}
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="font-semibold text-sm mb-3">{title}</h2>
      {children}
    </div>
  );
}

function NumField({ label, name, defaultValue, step }: { label: string; name: string; defaultValue?: number; step?: string }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <input
        type="number"
        name={name}
        step={step}
        defaultValue={defaultValue}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
      />
    </div>
  );
}

function Checkbox({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="rounded border-gray-300" />
      {label}
    </label>
  );
}
