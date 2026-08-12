import type { Patient, VisitNote } from "./types";

/**
 * The visit checklist is modeled on standard home-health-visit best practice (vitals, medication
 * reconciliation, functional/safety assessment) adapted for a twice-weekly elderly home-visit
 * program in a low-resource Haitian setting:
 *  - Hypertension and diabetes are the leading chronic conditions nurses manage here, so BP and
 *    glucose are first-class vitals rather than free text.
 *  - TB remains endemic in Haiti, so a simple symptom screen (cough >2 weeks, weight loss, night
 *    sweats) is included per WHO community-health-worker guidance.
 *  - Safe water / hygiene review reflects Haiti's ongoing cholera risk following the 2010 and 2022
 *    outbreaks — a quick prompt costs nothing and catches a preventable emergency early.
 *  - Fall risk, nutrition/hydration, and caregiver education mirror WHO's ICOPE (Integrated Care for
 *    Older People) home-visit checklist for elderly community care.
 */

export const MED_CHECK_ITEMS = [
  { key: "medReviewed", label: "Liste des médicaments actuels révisée avec le patient/l'aidant" },
  { key: "medSideEffects", label: "Effets secondaires ou réactions indésirables vérifiés" },
  { key: "medSupplySufficient", label: "Réserve de médicaments suffisante jusqu'à la prochaine visite confirmée" },
] as const;

export const FOLLOWUP_ITEMS = [
  { key: "followUpFallRisk", label: "Risque de chute / sécurité de la mobilité évalué" },
  { key: "followUpNutritionHydration", label: "État nutritionnel et hydratation vérifiés" },
  { key: "followUpHygieneWaterSafety", label: "Eau potable et pratiques d'hygiène révisées" },
  { key: "followUpTBScreen", label: "Dépistage des symptômes de la tuberculose (toux >2 semaines, perte de poids, sueurs nocturnes)" },
  { key: "followUpHomeSafety", label: "Sécurité du domicile vérifiée" },
  { key: "followUpCaregiverEducation", label: "Éducation de la famille / de l'aidant fournie" },
  { key: "followUpNextVisitConfirmed", label: "Date de la prochaine visite confirmée avec la famille" },
] as const;

export type MedCheckKey = (typeof MED_CHECK_ITEMS)[number]["key"];
export type FollowUpKey = (typeof FOLLOWUP_ITEMS)[number]["key"];

/** Which vitals apply to this patient, based on their care plan, for the completion tally. */
function applicableVitalsCount(patient: Patient): number {
  let n = 2; // temperature + pulse are always checked
  if (patient.carePlan.trackBP) n += 1; // counted as one combined reading
  if (patient.carePlan.trackGlucose) n += 1;
  if (patient.carePlan.trackWeight) n += 1;
  return n;
}

function vitalsCompletedCount(patient: Patient, note: VisitNote): number {
  let n = 0;
  if (note.temperature !== undefined && note.temperature !== null) n += 1;
  if (note.pulse !== undefined && note.pulse !== null) n += 1;
  if (patient.carePlan.trackBP && note.bpSystolic !== undefined && note.bpDiastolic !== undefined) n += 1;
  if (patient.carePlan.trackGlucose && note.glucose !== undefined && note.glucose !== null) n += 1;
  if (patient.carePlan.trackWeight && note.weight !== undefined && note.weight !== null) n += 1;
  return n;
}

export function getChecklistSummary(patient: Patient, note: VisitNote) {
  const vitalsTotal = applicableVitalsCount(patient);
  const vitalsDone = vitalsCompletedCount(patient, note);

  const medTotal = MED_CHECK_ITEMS.length;
  const medDone = MED_CHECK_ITEMS.filter((i) => note[i.key]).length;

  const followUpTotal = FOLLOWUP_ITEMS.length;
  const followUpDone = FOLLOWUP_ITEMS.filter((i) => note[i.key]).length;

  const total = vitalsTotal + medTotal + followUpTotal;
  const done = vitalsDone + medDone + followUpDone;

  return { total, done, vitalsTotal, vitalsDone, medTotal, medDone, followUpTotal, followUpDone };
}
