"use server";

import { v4 as uuid } from "uuid";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readDb, writeDb } from "./store";
import { getCurrentUser, setSessionCookie, generateDemoOtp, assertPatientAccess } from "./auth";
import { logAudit } from "./audit";
import { sendReportEmail } from "./email";
import { sendReportWhatsApp } from "./whatsapp";
import { buildReportNarrative, generateReportToken } from "./reports";
import { generateAvatarSvg, generateDiplomaSvg } from "./credentialAssets";
import { PLAN_PRICING, HOSPITAL_PARTNER_NAME } from "./servicePlans";
import type { MedicationGiven, TimeOffType, ServicePlanTier, PlanInterest } from "./types";

// ---------- Auth ----------

export async function requestLoginOtp(_prev: any, formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const returnTo = String(formData.get("returnTo") || "");
  const db = await readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return { step: "credentials" as const, error: "Courriel ou mot de passe invalide.", email, returnTo };
  }
  const otp = generateDemoOtp(user.email);
  return {
    step: "otp" as const,
    email: user.email,
    demoOtp: otp, // shown on-screen only because this is a sandboxed demo standing in for a real SMS/email OTP delivery
    error: null,
    returnTo,
  };
}

export async function verifyLoginOtp(_prev: any, formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const code = String(formData.get("code") || "").trim();
  const returnTo = String(formData.get("returnTo") || "");
  const db = await readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user) return { step: "credentials" as const, error: "Session expirée, veuillez vous reconnecter.", email, returnTo };
  const expected = generateDemoOtp(user.email);
  if (code !== expected) {
    return { step: "otp" as const, email, demoOtp: expected, error: "Code de vérification incorrect.", returnTo };
  }
  await setSessionCookie(user.id, user.role, true);
  await logAudit(user.id, user.name, "LOGIN", "User", user.id);
  if (returnTo && returnTo.startsWith("/")) {
    redirect(returnTo);
  }
  redirect(user.role === "NURSE" || user.role === "OWNER" ? "/nurse/dashboard" : "/family/dashboard");
}

// Logout now lives at app/logout/route.ts as a plain Route Handler instead of a Server Action —
// see that file for why (redirecting from a cookie-mutating Server Action is unreliable on some
// non-Vercel Next.js adapters, including the one this app deploys with on Netlify).

// ---------- Patients ----------

export async function createPatient(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "NURSE") throw new Error("UNAUTHORIZED");
  const db = await readDb();
  const id = uuid();
  const servicePlan = (String(formData.get("servicePlan") || "GOLD") as ServicePlanTier);
  db.patients.push({
    id,
    fullName: String(formData.get("fullName")),
    dob: String(formData.get("dob")),
    address: String(formData.get("address")),
    town: String(formData.get("town")),
    conditions: String(formData.get("conditions")),
    carePlan: {
      trackBP: formData.get("trackBP") === "on",
      trackGlucose: formData.get("trackGlucose") === "on",
      trackWound: formData.get("trackWound") === "on",
      trackWeight: formData.get("trackWeight") === "on",
      bpSystolicMax: Number(formData.get("bpSystolicMax") || 150),
      bpDiastolicMax: Number(formData.get("bpDiastolicMax") || 95),
      glucoseMax: Number(formData.get("glucoseMax") || 180),
      glucoseMin: Number(formData.get("glucoseMin") || 70),
    },
    emergencyContact: String(formData.get("emergencyContact")),
    emergencyPhone: String(formData.get("emergencyPhone")),
    cin: strOrUndef(formData.get("cin")),
    // The monthly fee always follows the chosen plan's list price — Gold and Platinum are priced
    // consistently across every patient, not negotiated ad hoc per family.
    monthlyFee: PLAN_PRICING[servicePlan],
    currency: "USD",
    createdAt: new Date().toISOString(),
    active: true,
    nurseId: user.id,
    servicePlan,
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "CREATE_PATIENT", "Patient", id);
  revalidatePath("/nurse/patients");
  redirect(`/nurse/patients/${id}`);
}

// Advisor-only: assign or change a patient's service plan. Changing plans automatically updates
// the monthly fee to the new plan's list price — the two are never allowed to drift apart.
export async function setPatientServicePlan(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "OWNER") throw new Error("UNAUTHORIZED");
  const patientId = String(formData.get("patientId"));
  const servicePlan = String(formData.get("servicePlan")) as ServicePlanTier;
  const db = await readDb();
  const patient = db.patients.find((p) => p.id === patientId);
  if (!patient) throw new Error("Patient introuvable.");
  patient.servicePlan = servicePlan;
  patient.monthlyFee = PLAN_PRICING[servicePlan];
  patient.planAssignedByAdvisorId = user.id;
  patient.planAssignedAt = new Date().toISOString();
  await writeDb(db);
  await logAudit(user.id, user.name, "SET_PATIENT_SERVICE_PLAN", "Patient", patientId);
  revalidatePath(`/nurse/patients/${patientId}`);
  revalidatePath(`/family/patient/${patientId}`);
}

// Platinum-only: the caregiver (or the advisor) contacts the partner hospital to request the
// patient be admitted as soon as possible. Logged as its own record so the family and advisor can
// see exactly when it was requested, by whom, and why — separate from the general message thread.
export async function requestHospitalAdmission(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "NURSE" && user.role !== "OWNER")) throw new Error("UNAUTHORIZED");
  const patientId = String(formData.get("patientId"));
  const reason = String(formData.get("reason") || "").trim();
  if (!reason) throw new Error("Le motif de la demande d'admission est obligatoire.");
  const db = await readDb();
  const patient = db.patients.find((p) => p.id === patientId);
  if (!patient) throw new Error("Patient introuvable.");
  if (patient.servicePlan !== "PLATINUM") {
    throw new Error("La demande d'admission accélérée est réservée aux patients du Forfait Platine.");
  }
  const id = uuid();
  const now = new Date().toISOString();
  db.hospitalAdmissionRequests.push({
    id,
    patientId,
    requestedByUserId: user.id,
    hospitalName: HOSPITAL_PARTNER_NAME,
    reason,
    status: "REQUESTED",
    createdAt: now,
    updatedAt: now,
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "REQUEST_HOSPITAL_ADMISSION", "Patient", patientId);
  revalidatePath(`/nurse/patients/${patientId}`);
  revalidatePath(`/family/patient/${patientId}`);
}

// ---------- Caregiver assignment ----------

// Only a Santeplis advisor (OWNER) assigns which nurse cares for a given patient — this is the
// step the family member abroad is ultimately relying on when they check a caregiver's credentials.
export async function assignCaregiver(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "OWNER") throw new Error("UNAUTHORIZED");
  const patientId = String(formData.get("patientId"));
  const nurseId = String(formData.get("nurseId"));
  const db = await readDb();
  const patient = db.patients.find((p) => p.id === patientId);
  if (!patient) throw new Error("Patient not found");
  const nurse = db.users.find((u) => u.id === nurseId && u.role === "NURSE");
  if (!nurse) throw new Error("Nurse not found");
  patient.nurseId = nurseId;
  patient.assignedByAdvisorId = user.id;
  patient.assignedAt = new Date().toISOString();
  await writeDb(db);
  await logAudit(user.id, user.name, "ASSIGN_CAREGIVER", "Patient", patientId);
  revalidatePath(`/nurse/patients/${patientId}`);
  revalidatePath(`/family/patient/${patientId}`);
  revalidatePath("/nurse/caregivers");
}

// Onboard a new, credentialed caregiver. Only a Santeplis advisor (OWNER) can do this — the
// advisor is the one accountable for having actually checked the diploma and license before the
// family ever sees the "verified" badge. A real photo/diploma file can be uploaded; if either is
// left blank, a clearly-labeled placeholder is generated so the demo flow never breaks.
export async function createCaregiver(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "OWNER") throw new Error("UNAUTHORIZED");

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const phone = String(formData.get("phone") || "").trim();
  const password = String(formData.get("password") || "").trim() || "demo1234";
  const credentialTitle = String(formData.get("credentialTitle") || "Infirmière Diplômée d'État (IDE)").trim();
  const school = String(formData.get("school") || "").trim();
  const graduationYear = Number(formData.get("graduationYear") || new Date().getFullYear());
  const licenseNumber = String(formData.get("licenseNumber") || "").trim();
  const cin = strOrUndef(formData.get("cin"));
  const yearsExperience = Number(formData.get("yearsExperience") || 0);
  const languages = String(formData.get("languages") || "Créole haïtien, Français")
    .split(",")
    .map((l) => l.trim())
    .filter(Boolean);
  const bio = String(formData.get("bio") || "").trim();

  if (!name || !email) throw new Error("Le nom et le courriel sont obligatoires.");

  const db = await readDb();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    throw new Error("Un compte existe déjà avec ce courriel.");
  }

  const nurseId = uuid();
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  const photoFile = formData.get("photo") as File | null;
  let photoUrl: string;
  if (photoFile && typeof photoFile !== "string" && photoFile.size) {
    const ext = photoFile.name.split(".").pop() || "jpg";
    const filename = `avatar-${nurseId}.${ext}`;
    fs.writeFileSync(path.join(uploadDir, filename), Buffer.from(await photoFile.arrayBuffer()));
    photoUrl = `/uploads/${filename}`;
  } else {
    const filename = `avatar-${nurseId}.svg`;
    fs.writeFileSync(path.join(uploadDir, filename), generateAvatarSvg(name));
    photoUrl = `/uploads/${filename}`;
  }

  const diplomaFile = formData.get("diploma") as File | null;
  let diplomaUrl: string;
  if (diplomaFile && typeof diplomaFile !== "string" && diplomaFile.size) {
    const ext = diplomaFile.name.split(".").pop() || "pdf";
    const filename = `diploma-${nurseId}.${ext}`;
    fs.writeFileSync(path.join(uploadDir, filename), Buffer.from(await diplomaFile.arrayBuffer()));
    diplomaUrl = `/uploads/${filename}`;
  } else {
    const filename = `diploma-${nurseId}.svg`;
    fs.writeFileSync(
      path.join(uploadDir, filename),
      generateDiplomaSvg({ name, school, graduationYear, licenseNumber, yearsExperience, credentialTitle })
    );
    diplomaUrl = `/uploads/${filename}`;
  }

  const now = new Date().toISOString();
  db.users.push({
    id: nurseId,
    email,
    passwordHash: bcrypt.hashSync(password, 8),
    role: "NURSE",
    name,
    locale: "fr",
    phone: phone || undefined,
    createdAt: now,
  });
  db.caregiverProfiles.push({
    id: uuid(),
    userId: nurseId,
    photoUrl,
    credentialTitle,
    licenseNumber,
    cin,
    school,
    graduationYear,
    yearsExperience,
    languages,
    bio,
    diplomaUrl,
    verifiedByUserId: user.id,
    verifiedAt: now,
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "CREATE_CAREGIVER", "User", nurseId);
  revalidatePath("/nurse/caregivers");
  redirect(`/nurse/caregivers/${nurseId}`);
}

// Advisor logs a caregiver's time off (vacation, sick leave, other) so it shows up alongside that
// caregiver's performance numbers — a quiet period should read as "on approved leave," not "went quiet."
export async function addCaregiverTimeOff(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "OWNER") throw new Error("UNAUTHORIZED");
  const nurseId = String(formData.get("nurseId"));
  const type = String(formData.get("type") || "VACATION") as TimeOffType;
  const startDate = String(formData.get("startDate"));
  const endDate = String(formData.get("endDate"));
  if (!startDate || !endDate) throw new Error("Les dates de début et de fin sont obligatoires.");

  const db = await readDb();
  db.caregiverTimeOff.push({
    id: uuid(),
    userId: nurseId,
    type,
    startDate: new Date(startDate).toISOString(),
    endDate: new Date(endDate).toISOString(),
    note: strOrUndef(formData.get("note")),
    createdAt: new Date().toISOString(),
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "ADD_CAREGIVER_TIME_OFF", "User", nurseId);
  revalidatePath(`/nurse/caregivers/${nurseId}`);
}

// ---------- Visits ----------

export async function scheduleVisits(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "NURSE") throw new Error("UNAUTHORIZED");
  const patientId = String(formData.get("patientId"));
  const startDate = String(formData.get("startDate"));
  const weeks = Number(formData.get("weeks") || 4);
  const daysOfWeek = [...new Set(formData.getAll("daysOfWeek").map(Number))]; // 0-6, deduplicated

  const db = await readDb();
  const patient = db.patients.find((p) => p.id === patientId);
  if (!patient) throw new Error("Patient introuvable.");
  // Gold is priced and scoped as a twice-weekly home-visit service — more frequent visits require
  // upgrading the patient to Platinum first (see setPatientServicePlan).
  if (patient.servicePlan === "GOLD" && daysOfWeek.length > 2) {
    throw new Error(
      "Le Forfait Or est limité à deux visites à domicile par semaine. Passez le patient au Forfait Platine pour une fréquence plus élevée."
    );
  }
  const start = new Date(startDate);
  for (let w = 0; w < weeks; w++) {
    for (const dow of daysOfWeek) {
      const d = new Date(start);
      const diff = (dow - d.getDay() + 7) % 7;
      d.setDate(d.getDate() + diff + w * 7);
      db.visits.push({
        id: uuid(),
        patientId,
        nurseId: user.id,
        scheduledAt: d.toISOString(),
        status: "SCHEDULED",
        createdAt: new Date().toISOString(),
      });
    }
  }
  await writeDb(db);
  await logAudit(user.id, user.name, "SCHEDULE_VISITS", "Patient", patientId);
  revalidatePath("/nurse/calendar");
  redirect("/nurse/calendar");
}

export async function saveVisitNote(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "NURSE") throw new Error("UNAUTHORIZED");
  const visitId = String(formData.get("visitId"));
  const db = await readDb();
  const visit = db.visits.find((v) => v.id === visitId);
  if (!visit) throw new Error("Visit not found");
  const patient = db.patients.find((p) => p.id === visit.patientId);
  if (!patient) throw new Error("Patient not found");

  const bpSystolic = numOrUndef(formData.get("bpSystolic"));
  const bpDiastolic = numOrUndef(formData.get("bpDiastolic"));
  const glucose = numOrUndef(formData.get("glucose"));

  let abnormalFlag = false;
  const abnormalReasons: string[] = [];
  if (patient.carePlan.trackBP && bpSystolic && bpDiastolic) {
    if (bpSystolic > patient.carePlan.bpSystolicMax || bpDiastolic > patient.carePlan.bpDiastolicMax) {
      abnormalFlag = true;
      abnormalReasons.push(
        `Blood pressure ${bpSystolic}/${bpDiastolic} exceeds care-plan threshold (${patient.carePlan.bpSystolicMax}/${patient.carePlan.bpDiastolicMax}).`
      );
    }
  }
  if (patient.carePlan.trackGlucose && glucose) {
    if (glucose > patient.carePlan.glucoseMax || glucose < patient.carePlan.glucoseMin) {
      abnormalFlag = true;
      abnormalReasons.push(
        `Glucose ${glucose} mg/dL is outside care-plan range (${patient.carePlan.glucoseMin}-${patient.carePlan.glucoseMax}).`
      );
    }
  }

  const medNames = formData.getAll("medName").map(String);
  const medDosages = formData.getAll("medDosage").map(String);
  const medGivenFlags = formData.getAll("medGiven").map(String);
  const medicationsGiven: MedicationGiven[] = medNames.map((name, i) => ({
    name,
    dosage: medDosages[i] || "",
    given: medGivenFlags.includes(name),
  }));

  const referralNeeded = formData.get("referralNeeded") === "on";
  if (referralNeeded) {
    abnormalReasons.push("Nurse recommended referral to physician/clinic during this visit.");
  }

  const existing = db.visitNotes.find((n) => n.visitId === visitId);
  const now = new Date().toISOString();
  const noteData = {
    id: existing?.id || uuid(),
    visitId,
    bpSystolic,
    bpDiastolic,
    glucose,
    temperature: numOrUndef(formData.get("temperature")),
    weight: numOrUndef(formData.get("weight")),
    pulse: numOrUndef(formData.get("pulse")),
    respiratoryRate: numOrUndef(formData.get("respiratoryRate")),
    spo2: numOrUndef(formData.get("spo2")),
    woundAssessment: strOrUndef(formData.get("woundAssessment")),
    medicationsGiven,
    medReviewed: formData.get("medReviewed") === "on",
    medSideEffects: formData.get("medSideEffects") === "on",
    medSupplySufficient: formData.get("medSupplySufficient") === "on",
    followUpFallRisk: formData.get("followUpFallRisk") === "on",
    followUpNutritionHydration: formData.get("followUpNutritionHydration") === "on",
    followUpHygieneWaterSafety: formData.get("followUpHygieneWaterSafety") === "on",
    followUpTBScreen: formData.get("followUpTBScreen") === "on",
    followUpHomeSafety: formData.get("followUpHomeSafety") === "on",
    followUpCaregiverEducation: formData.get("followUpCaregiverEducation") === "on",
    followUpNextVisitConfirmed: formData.get("followUpNextVisitConfirmed") === "on",
    referralNeeded,
    referralDetail: strOrUndef(formData.get("referralDetail")),
    painScale: numOrUndef(formData.get("painScale")),
    mobilityNotes: strOrUndef(formData.get("mobilityNotes")),
    moodNotes: strOrUndef(formData.get("moodNotes")),
    narrative: strOrUndef(formData.get("narrative")),
    abnormalFlag: abnormalFlag || referralNeeded,
    abnormalDetail: abnormalReasons.join(" ") || undefined,
    recordedAt: now,
    createdAt: existing?.createdAt || now,
  };

  if (existing) {
    db.visitNotes = db.visitNotes.map((n) => (n.visitId === visitId ? noteData : n));
  } else {
    db.visitNotes.push(noteData);
  }

  // Handle photo uploads (wound photos, medication packaging, etc.)
  const files = formData.getAll("photos") as File[];
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
  for (const file of files) {
    if (!file || typeof file === "string" || !file.size) continue;
    const ext = file.name.split(".").pop() || "jpg";
    const filename = `${uuid()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(uploadDir, filename), buffer);
    db.photos.push({
      id: uuid(),
      visitId,
      patientId: patient.id,
      url: `/uploads/${filename}`,
      caption: strOrUndef(formData.get("photoCaption")),
      createdAt: new Date().toISOString(),
    });
  }

  visit.status = "COMPLETED";
  visit.checkInAt = visit.checkInAt || new Date().toISOString();
  visit.checkOutAt = new Date().toISOString();

  await writeDb(db);
  await logAudit(user.id, user.name, "SAVE_VISIT_NOTE", "Visit", visitId);
  if (abnormalFlag) {
    await logAudit(user.id, user.name, "ABNORMAL_VITALS_ESCALATION", "Patient", patient.id);
  }
  if (referralNeeded) {
    await logAudit(user.id, user.name, "REFERRAL_RECOMMENDED", "Patient", patient.id);
  }
  revalidatePath(`/nurse/visits/${visitId}`);
  revalidatePath("/nurse/calendar");
  redirect(`/nurse/patients/${patient.id}`);
}

export async function markVisitStatus(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "NURSE") throw new Error("UNAUTHORIZED");
  const visitId = String(formData.get("visitId"));
  const status = String(formData.get("status")) as any;
  const db = await readDb();
  const visit = db.visits.find((v) => v.id === visitId);
  if (!visit) throw new Error("Visit not found");
  visit.status = status;
  await writeDb(db);
  await logAudit(user.id, user.name, "UPDATE_VISIT_STATUS", "Visit", visitId);
  revalidatePath("/nurse/calendar");
}

// ---------- Reports ----------

export async function generateReport(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "NURSE") throw new Error("UNAUTHORIZED");
  const patientId = String(formData.get("patientId"));
  const db = await readDb();
  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 14);

  const narrative = await buildReportNarrative(patientId, periodStart, periodEnd);
  const { token, tokenExpiresAt } = generateReportToken();
  const id = uuid();
  db.reports.unshift({
    id,
    patientId,
    periodStart: periodStart.toISOString(),
    periodEnd: periodEnd.toISOString(),
    narrative,
    token,
    tokenExpiresAt,
    createdAt: new Date().toISOString(),
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "GENERATE_REPORT", "Patient", patientId);
  revalidatePath(`/nurse/reports/${patientId}`);
  redirect(`/nurse/reports/${patientId}`);
}

export async function sendReportByEmail(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "NURSE") throw new Error("UNAUTHORIZED");
  const reportId = String(formData.get("reportId"));
  const db = await readDb();
  const report = db.reports.find((r) => r.id === reportId);
  if (!report) throw new Error("Report not found");
  const patient = db.patients.find((p) => p.id === report.patientId);
  const links = db.familyLinks.filter((f) => f.patientId === report.patientId);
  const baseUrl = process.env.APP_URL || "http://localhost:3000";

  for (const link of links) {
    const famUser = db.users.find((u) => u.id === link.userId);
    if (!famUser?.email) continue;
    await sendReportEmail({
      toEmail: famUser.email,
      toName: famUser.name,
      patientId: report.patientId,
      reportId: report.id,
      patientName: patient?.fullName || "le patient",
      reportUrl: `${baseUrl}/r/${report.token}`,
      locale: famUser.locale,
    });
  }
  report.sentAt = new Date().toISOString();
  await writeDb(db);
  await logAudit(user.id, user.name, "SEND_REPORT_EMAIL", "Report", reportId);
  revalidatePath(`/nurse/reports/${report.patientId}`);
}

export async function sendReportByWhatsApp(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "NURSE") throw new Error("UNAUTHORIZED");
  const reportId = String(formData.get("reportId"));
  const db = await readDb();
  const report = db.reports.find((r) => r.id === reportId);
  if (!report) throw new Error("Report not found");
  const patient = db.patients.find((p) => p.id === report.patientId);
  const links = db.familyLinks.filter((f) => f.patientId === report.patientId);
  const baseUrl = process.env.APP_URL || "http://localhost:3000";

  for (const link of links) {
    const famUser = db.users.find((u) => u.id === link.userId);
    if (!famUser?.phone) continue;
    await sendReportWhatsApp({
      toPhone: famUser.phone,
      toName: famUser.name,
      patientId: report.patientId,
      reportId: report.id,
      patientName: patient?.fullName || "le patient",
      reportUrl: `${baseUrl}/r/${report.token}`,
      locale: famUser.locale,
    });
  }
  report.whatsappSentAt = new Date().toISOString();
  await writeDb(db);
  await logAudit(user.id, user.name, "SEND_REPORT_WHATSAPP", "Report", reportId);
  revalidatePath(`/nurse/reports/${report.patientId}`);
}

// ---------- Billing ----------

export async function createInvoice(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "NURSE") throw new Error("UNAUTHORIZED");
  const patientId = String(formData.get("patientId"));
  const db = await readDb();
  const patient = db.patients.find((p) => p.id === patientId);
  if (!patient) throw new Error("Patient not found");

  const labels = formData.getAll("itemLabel").map(String);
  const amounts = formData.getAll("itemAmount").map(Number);
  const manualItems = labels
    .map((label, i) => ({ label, amount: amounts[i] || 0 }))
    .filter((i) => i.label.trim().length > 0);

  // Pull in any Santeplis stock-room supplies used on this patient (because she didn't have her own)
  // that haven't been billed yet — this is where the "at a cost to the parent" policy actually
  // reaches the family's invoice, rather than being tracked in the stock room only.
  const unbilledUsages = db.supplyUsages.filter((u) => u.patientId === patientId && !u.billed);
  const supplyChargeItems = unbilledUsages.map((u) => {
    const item = db.inventoryItems.find((i) => i.id === u.itemId);
    return { label: `${item?.name || u.itemId} × ${u.quantity}${item ? " " + item.unit + "(s)" : ""} (fourniture Santeplis)`, amount: u.totalCost };
  });
  const supplyItems = [...manualItems, ...supplyChargeItems];

  const baseFee = Number(formData.get("baseFee") || patient.monthlyFee);
  const total = baseFee + supplyItems.reduce((s, i) => s + i.amount, 0);

  const id = uuid();
  db.invoices.unshift({
    id,
    patientId,
    periodLabel: String(formData.get("periodLabel")),
    baseFee,
    supplyItems,
    total,
    currency: "USD",
    status: "PENDING",
    dueDate: new Date(String(formData.get("dueDate"))).toISOString(),
    createdAt: new Date().toISOString(),
  });
  for (const u of unbilledUsages) {
    u.billed = true;
    u.invoiceId = id;
  }
  await writeDb(db);
  await logAudit(user.id, user.name, "CREATE_INVOICE", "Patient", patientId);
  revalidatePath("/nurse/billing");
  redirect("/nurse/billing");
}

// Payment is now handled by payInvoiceWithMethod in lib/billingActions.ts, which requires the
// family member to pay with one of their own saved payment methods (see the billing rework).

// ---------- Messaging ----------

export async function sendMessage(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const patientId = String(formData.get("patientId"));
  const hasAccess = await assertPatientAccess(user.id, user.role, patientId);
  if (!hasAccess) throw new Error("UNAUTHORIZED");
  const body = String(formData.get("body") || "").trim();
  if (!body) return;
  const db = await readDb();
  db.messages.push({
    id: uuid(),
    patientId,
    senderId: user.id,
    senderName: user.name,
    senderRole: user.role,
    body,
    createdAt: new Date().toISOString(),
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "SEND_MESSAGE", "Patient", patientId);
  revalidatePath(`/nurse/patients/${patientId}`);
  revalidatePath(`/family/patient/${patientId}`);
}

// ---------- Medications ----------

export async function addMedication(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "NURSE") throw new Error("UNAUTHORIZED");
  const patientId = String(formData.get("patientId"));
  const db = await readDb();
  db.medicationSchedules.push({
    id: uuid(),
    patientId,
    name: String(formData.get("name")),
    dosage: String(formData.get("dosage")),
    frequency: String(formData.get("frequency")),
    refillDate: formData.get("refillDate") ? new Date(String(formData.get("refillDate"))).toISOString() : undefined,
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "ADD_MEDICATION", "Patient", patientId);
  revalidatePath(`/nurse/patients/${patientId}`);
}

// ---------- Public feedback (no account needed) ----------

// Anyone with the link can leave feedback on the mockup — this is intentionally open, unlike every
// other action in this file, since it's meant for friends trying the demo before they'd ever have a
// Santeplis account. No PHI is involved, so it doesn't go through the audit log either.
export async function submitFeedback(formData: FormData) {
  const comments = String(formData.get("comments") || "").trim();
  if (!comments) throw new Error("Merci d'ajouter un commentaire.");
  const rating = Number(formData.get("rating") || 0);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("La note doit être comprise entre 1 et 5.");
  }
  const planInterest = String(formData.get("planInterest") || "UNSURE") as PlanInterest;
  const db = await readDb();
  db.feedbackEntries.push({
    id: uuid(),
    name: strOrUndef(formData.get("name")),
    email: strOrUndef(formData.get("email")),
    planInterest,
    rating,
    comments,
    createdAt: new Date().toISOString(),
  });
  await writeDb(db);
  revalidatePath("/nurse/feedback");
  redirect("/feedback?sent=1");
}

function numOrUndef(v: FormDataEntryValue | null): number | undefined {
  if (v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isNaN(n) ? undefined : n;
}
function strOrUndef(v: FormDataEntryValue | null): string | undefined {
  if (v === null) return undefined;
  const s = String(v).trim();
  return s.length ? s : undefined;
}
