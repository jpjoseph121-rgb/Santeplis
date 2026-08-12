import type { PaymentMethod } from "./types";

// Masks an email the same way a real PayPal-style checkout would show it back to you:
// enough to recognize it, never enough to be useful to anyone else.
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  const visible = local.slice(0, 1) || "*";
  return `${visible}***@${domain}`;
}

// A short, safe-to-display label for a payment method — never the full card number, never the
// full PayPal email, regardless of who's looking at it.
export function describePaymentMethod(pm: PaymentMethod): string {
  if (pm.type === "CARD") {
    return `${pm.brand || "Carte"} •••• ${pm.last4 || "----"}${pm.expMonth && pm.expYear ? ` (exp. ${String(pm.expMonth).padStart(2, "0")}/${pm.expYear})` : ""}`;
  }
  return `PayPal — ${pm.paypalEmailMasked || "compte lié"}`;
}

export const ADDED_VIA_LABELS: Record<string, string> = {
  ONLINE_SELF_SERVICE: "ajouté en ligne par la famille",
  ADVISOR_PHONE: "ajouté par la conseillère (information reçue par téléphone)",
};
