"use server";

import { v4 as uuid } from "uuid";
import { revalidatePath } from "next/cache";
import { readDb, writeDb } from "./store";
import { getCurrentUser, assertPatientAccess } from "./auth";
import { logAudit } from "./audit";
import { maskEmail } from "./billing";
import type { PaymentMethodType, PaymentMethodAddedVia, DB } from "./types";

// Ensures exactly one billing account exists per patient, opening it (rather than erroring) the
// first time either payment path is used — the account is "billable until the service is
// discontinued," so it should simply come into existence the moment it's needed.
function ensureBillingAccount(db: DB, patientId: string) {
  let account = db.billingAccounts.find((a) => a.patientId === patientId);
  if (!account) {
    account = { id: uuid(), patientId, status: "ACTIVE", createdAt: new Date().toISOString() };
    db.billingAccounts.push(account);
  }
  return account;
}

function buildPaymentMethodFields(formData: FormData): {
  type: PaymentMethodType;
  brand?: string;
  last4?: string;
  expMonth?: number;
  expYear?: number;
  cardholderName?: string;
  paypalEmailMasked?: string;
} {
  const type = String(formData.get("type") || "CARD") as PaymentMethodType;
  if (type === "PAYPAL") {
    const email = String(formData.get("paypalEmail") || "").trim();
    if (!email) throw new Error("L'adresse courriel du compte PayPal est obligatoire.");
    return { type, paypalEmailMasked: maskEmail(email) };
  }
  // CARD — intentionally, only the last 4 digits are ever accepted/stored, never a full card
  // number, the same way a real tokenized checkout (Stripe Elements, PayPal, etc.) would only ever
  // hand your server a token plus the last 4 digits.
  const last4 = String(formData.get("last4") || "").trim().slice(-4);
  if (!/^\d{4}$/.test(last4)) throw new Error("Les 4 derniers chiffres de la carte sont obligatoires.");
  return {
    type,
    brand: String(formData.get("brand") || "Carte").trim(),
    last4,
    expMonth: Number(formData.get("expMonth") || 0) || undefined,
    expYear: Number(formData.get("expYear") || 0) || undefined,
    cardholderName: String(formData.get("cardholderName") || "").trim() || undefined,
  };
}

// Path 1: the family member sets this up themselves, online — the account stays open and billable
// against this method until the family discontinues service.
export async function addPaymentMethodSelf(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "FAMILY") throw new Error("UNAUTHORIZED");
  const patientId = String(formData.get("patientId"));
  const hasAccess = await assertPatientAccess(user.id, user.role, patientId);
  if (!hasAccess) throw new Error("UNAUTHORIZED");

  const db = await readDb();
  ensureBillingAccount(db, patientId);
  const fields = buildPaymentMethodFields(formData);
  const id = uuid();
  db.paymentMethods.push({
    id,
    patientId,
    ownerUserId: user.id,
    ...fields,
    addedVia: "ONLINE_SELF_SERVICE",
    addedByUserId: user.id,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "ADD_PAYMENT_METHOD_SELF", "Patient", patientId);
  revalidatePath("/family/billing");
}

// Path 2: the family member calls the advisor and reads their billing info over the phone. Only
// the advisor (OWNER) can do this, and only the last 4 digits / masked email are ever recorded —
// nothing more sensitive than that passes into permanent storage even here.
export async function addPaymentMethodForFamily(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "OWNER") throw new Error("UNAUTHORIZED");
  const patientId = String(formData.get("patientId"));
  const familyUserId = String(formData.get("familyUserId"));

  const db = await readDb();
  const isLinked = db.familyLinks.some((f) => f.userId === familyUserId && f.patientId === patientId);
  if (!isLinked) throw new Error("Ce membre de la famille n'est pas lié à ce patient.");
  ensureBillingAccount(db, patientId);
  const fields = buildPaymentMethodFields(formData);
  const id = uuid();
  db.paymentMethods.push({
    id,
    patientId,
    ownerUserId: familyUserId,
    ...fields,
    addedVia: "ADVISOR_PHONE" as PaymentMethodAddedVia,
    addedByUserId: user.id,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "ADD_PAYMENT_METHOD_PHONE", "User", familyUserId);
  revalidatePath(`/nurse/patients/${patientId}/billing`);
}

// Only the method's own owner, or the advisor, can remove it — a caregiver has no route to this
// action at all (it isn't reachable from any nurse-facing page), and another family member can't
// remove or even see it in the first place.
export async function removePaymentMethod(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  const paymentMethodId = String(formData.get("paymentMethodId"));
  const db = await readDb();
  const pm = db.paymentMethods.find((p) => p.id === paymentMethodId);
  if (!pm) throw new Error("Moyen de paiement introuvable.");
  if (user.role !== "OWNER" && user.id !== pm.ownerUserId) throw new Error("UNAUTHORIZED");
  pm.status = "REMOVED";
  await writeDb(db);
  await logAudit(user.id, user.name, "REMOVE_PAYMENT_METHOD", "User", pm.ownerUserId);
  revalidatePath("/family/billing");
  revalidatePath(`/nurse/patients/${pm.patientId}/billing`);
}

// A family member can only ever pay with a payment method they themselves own — even though the
// billing account (and the invoice) is shared across everyone linked to the patient, one family
// member can never charge another family member's saved card or PayPal account.
export async function payInvoiceWithMethod(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "FAMILY") throw new Error("UNAUTHORIZED");
  const invoiceId = String(formData.get("invoiceId"));
  const paymentMethodId = String(formData.get("paymentMethodId"));

  const db = await readDb();
  const invoice = db.invoices.find((i) => i.id === invoiceId);
  if (!invoice) throw new Error("Facture introuvable.");
  const hasAccess = await assertPatientAccess(user.id, user.role, invoice.patientId);
  if (!hasAccess) throw new Error("UNAUTHORIZED");

  const method = db.paymentMethods.find((p) => p.id === paymentMethodId);
  if (!method || method.status !== "ACTIVE" || method.ownerUserId !== user.id || method.patientId !== invoice.patientId) {
    throw new Error("Ce moyen de paiement n'est pas disponible pour vous sur ce compte.");
  }

  invoice.status = "PAID";
  invoice.paidAt = new Date().toISOString();
  invoice.paidByUserId = user.id;
  invoice.paidByPaymentMethodId = paymentMethodId;
  await writeDb(db);
  await logAudit(user.id, user.name, "PAY_INVOICE", "Invoice", invoiceId);
  revalidatePath("/family/billing");
}

// Advisor-only: open or close a patient's billing account (e.g. when care ends).
export async function setBillingAccountStatus(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "OWNER") throw new Error("UNAUTHORIZED");
  const patientId = String(formData.get("patientId"));
  const status = String(formData.get("status")) as "ACTIVE" | "CLOSED";

  const db = await readDb();
  const account = ensureBillingAccount(db, patientId);
  account.status = status;
  account.closedAt = status === "CLOSED" ? new Date().toISOString() : undefined;
  await writeDb(db);
  await logAudit(user.id, user.name, "UPDATE_BILLING_ACCOUNT_STATUS", "Patient", patientId);
  revalidatePath(`/nurse/patients/${patientId}/billing`);
}
