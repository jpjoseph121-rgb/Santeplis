import { readDb } from "./store";
import { getChecklistSummary } from "./checklist";
import type { Patient, VisitNote } from "./types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Everything an advisor needs to assess one caregiver's performance at a glance: how much care
 * she's actually delivering (visit counts, completion rate, checklist thoroughness), what she's
 * generating for the business (revenue on her current patient roster), how attentive she's been
 * (escalations/referrals she's flagged), and how much time off she's taken — so a quiet stretch
 * reads correctly as "on approved leave" rather than "underperforming."
 */
export async function getCaregiverStats(nurseId: string) {
  const db = await readDb();
  const nurse = db.users.find((u) => u.id === nurseId && u.role === "NURSE");
  const profile = db.caregiverProfiles.find((c) => c.userId === nurseId);

  const visits = db.visits.filter((v) => v.nurseId === nurseId);
  const completed = visits.filter((v) => v.status === "COMPLETED");
  const missed = visits.filter((v) => v.status === "MISSED");
  const scheduled = visits.filter((v) => v.status === "SCHEDULED");
  const completionRate = completed.length + missed.length > 0
    ? Math.round((completed.length / (completed.length + missed.length)) * 100)
    : 100;

  const assignedPatients = db.patients.filter((p) => p.nurseId === nurseId);
  // Revenue attribution is based on the caregiver's *current* patient roster — a reasonable
  // approximation for a demo this size; a production version would attribute revenue to whoever
  // was assigned to the patient during each billing period, not just today's assignment.
  const assignedPatientIds = new Set(assignedPatients.map((p) => p.id));
  const paidInvoices = db.invoices.filter((i) => assignedPatientIds.has(i.patientId) && i.status === "PAID");
  const revenueGenerated = paidInvoices.reduce((s, i) => s + i.total, 0);
  const outstandingInvoices = db.invoices.filter(
    (i) => assignedPatientIds.has(i.patientId) && i.status !== "PAID"
  );

  const nurseAuditLogs = db.auditLogs.filter((l) => l.userId === nurseId);
  const escalationsCount = nurseAuditLogs.filter((l) => l.action === "ABNORMAL_VITALS_ESCALATION").length;
  const referralsCount = nurseAuditLogs.filter((l) => l.action === "REFERRAL_RECOMMENDED").length;

  const notesWithPatient: { note: VisitNote; patient: Patient }[] = completed
    .map((v) => ({
      note: db.visitNotes.find((n) => n.visitId === v.id),
      patient: db.patients.find((p) => p.id === v.patientId),
    }))
    .filter((x): x is { note: VisitNote; patient: Patient } => !!x.note && !!x.patient);
  let checklistTotal = 0;
  let checklistDone = 0;
  for (const { note, patient } of notesWithPatient) {
    const summary = getChecklistSummary(patient, note);
    checklistTotal += summary.total;
    checklistDone += summary.done;
  }
  const avgChecklistCompletion = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 100;

  const timeOffEntries = db.caregiverTimeOff
    .filter((t) => t.userId === nurseId)
    .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
  const timeOffDays = timeOffEntries.reduce((sum, t) => {
    const days = Math.max(1, Math.round((new Date(t.endDate).getTime() - new Date(t.startDate).getTime()) / MS_PER_DAY) + 1);
    return sum + days;
  }, 0);
  const upcomingTimeOff = timeOffEntries.filter((t) => new Date(t.endDate).getTime() >= Date.now());

  const tenureDays = nurse ? Math.round((Date.now() - new Date(nurse.createdAt).getTime()) / MS_PER_DAY) : 0;

  return {
    nurse,
    profile,
    visitsTotal: visits.length,
    visitsCompleted: completed.length,
    visitsMissed: missed.length,
    visitsScheduled: scheduled.length,
    completionRate,
    activePatientsCount: assignedPatients.filter((p) => p.active).length,
    assignedPatients,
    revenueGenerated,
    outstandingInvoicesCount: outstandingInvoices.length,
    escalationsCount,
    referralsCount,
    avgChecklistCompletion,
    timeOffEntries,
    timeOffDays,
    upcomingTimeOff,
    tenureDays,
  };
}
