import { v4 as uuid } from "uuid";
import { readDb } from "./store";
import type { Visit, VisitNote } from "./types";

export async function getVisitsWithNotes(patientId: string) {
  const db = await readDb();
  const visits = db.visits
    .filter((v) => v.patientId === patientId)
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  return visits.map((v) => ({
    visit: v,
    note: db.visitNotes.find((n) => n.visitId === v.id) || null,
    photos: db.photos.filter((p) => p.visitId === v.id),
  }));
}

export async function getVitalsSeries(patientId: string, sinceDays = 42) {
  const cutoff = Date.now() - sinceDays * 24 * 60 * 60 * 1000;
  const rows = (await getVisitsWithNotes(patientId)).filter(
    (r) => r.note && r.visit.status === "COMPLETED" && new Date(r.visit.scheduledAt).getTime() >= cutoff
  );
  return rows.map((r) => ({
    date: new Date(r.visit.scheduledAt).toLocaleDateString("en-CA"),
    systolic: r.note!.bpSystolic ?? null,
    diastolic: r.note!.bpDiastolic ?? null,
    glucose: r.note!.glucose ?? null,
    weight: r.note!.weight ?? null,
    pulse: r.note!.pulse ?? null,
    spo2: r.note!.spo2 ?? null,
  }));
}

export async function getMedicationAdherence(patientId: string, sinceDays = 14) {
  const cutoff = Date.now() - sinceDays * 24 * 60 * 60 * 1000;
  const rows = (await getVisitsWithNotes(patientId)).filter(
    (r) => r.note && r.visit.status === "COMPLETED" && new Date(r.visit.scheduledAt).getTime() >= cutoff
  );
  let given = 0;
  let total = 0;
  for (const r of rows) {
    for (const m of r.note!.medicationsGiven) {
      total += 1;
      if (m.given) given += 1;
    }
  }
  return total === 0 ? 100 : Math.round((given / total) * 100);
}

export async function buildReportNarrative(patientId: string, periodStart: Date, periodEnd: Date): Promise<string> {
  const rows = (await getVisitsWithNotes(patientId)).filter((r) => {
    const t = new Date(r.visit.scheduledAt).getTime();
    return t >= periodStart.getTime() && t <= periodEnd.getTime();
  });
  const completed = rows.filter((r) => r.visit.status === "COMPLETED");
  const missed = rows.filter((r) => r.visit.status === "MISSED");
  const abnormal = completed.filter((r) => r.note?.abnormalFlag);
  const adherence = await getMedicationAdherence(patientId, 14);

  const lines: string[] = [];
  lines.push(
    `${completed.length} des ${rows.length} visites prévues ont été effectuées durant cette période` +
      (missed.length ? `, dont ${missed.length} manquée(s) et reprogrammée(s).` : ".")
  );
  lines.push(`Observance du traitement sur la période : ${adherence}%.`);
  if (abnormal.length) {
    lines.push(
      `Attention : ${abnormal.length} visite(s) ont enregistré un signe vital hors des limites du plan de soins. ${abnormal
        .map((a) => a.note?.abnormalDetail)
        .filter(Boolean)
        .join(" ")}`
    );
  } else {
    lines.push("Tous les signes vitaux enregistrés sont restés dans les limites attendues pour le plan de soins de ce patient.");
  }
  const lastNarrative = completed[completed.length - 1]?.note?.narrative;
  if (lastNarrative) {
    lines.push(`Note de la visite la plus récente (écrite par l'infirmière) : « ${lastNarrative} »`);
  }
  return lines.join(" ");
}

export function generateReportToken(): { token: string; tokenExpiresAt: string } {
  return {
    token: uuid(),
    tokenExpiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
  };
}
