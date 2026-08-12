import { v4 as uuid } from "uuid";
import { readDb, writeDb } from "./store";

/**
 * Mock WhatsApp report sender.
 *
 * In production this would call a WhatsApp Business Solution Provider (e.g. Twilio, 360dialog,
 * Wati) to send a templated message to the family member's phone number. Like the email channel,
 * only a secure, expiring link is sent — never raw clinical data — and the provider relationship,
 * per-message cost, and template-approval process are a real production consideration (see the
 * business-case notes) rather than something this demo needs to solve. For this demo, the "send"
 * is simulated and logged so the flow can be reviewed end to end without a paid WhatsApp account.
 */
export async function sendReportWhatsApp(params: {
  toPhone: string;
  toName: string;
  patientId: string;
  reportId: string;
  patientName: string;
  reportUrl: string;
  locale: string;
}) {
  const message = whatsappMessage(params.patientName, params.reportUrl, params.locale);
  const db = await readDb();
  db.whatsappLog.unshift({
    id: uuid(),
    toPhone: params.toPhone,
    toName: params.toName,
    patientId: params.patientId,
    reportId: params.reportId,
    message,
    sentAt: new Date().toISOString(),
  });
  await writeDb(db);
  return { id: uuid(), message };
}

function whatsappMessage(patientName: string, reportUrl: string, locale: string): string {
  const templates: Record<string, string> = {
    fr: `Santeplis — Un nouveau rapport de soins pour ${patientName} est prêt. Consultez-le en toute sécurité ici : ${reportUrl} (lien valable 60 jours, connexion requise).`,
    en: `Santeplis — A new care report for ${patientName} is ready. View it securely here: ${reportUrl} (link valid 60 days, login required).`,
    es: `Santeplis — Hay un nuevo informe de cuidado para ${patientName}. Véalo aquí: ${reportUrl} (enlace válido 60 días, inicio de sesión requerido).`,
    pt: `Santeplis — Um novo relatório de cuidados para ${patientName} está pronto. Veja aqui: ${reportUrl} (link válido por 60 dias, login necessário).`,
  };
  return templates[locale] || templates.fr;
}
