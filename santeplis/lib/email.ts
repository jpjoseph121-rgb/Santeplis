import { v4 as uuid } from "uuid";
import { readDb, writeDb } from "./store";

/**
 * Mock transactional-email sender.
 *
 * In production this calls a transactional email provider (e.g. Resend, Postmark, SendGrid) to
 * notify each family member that a new report is ready. The email contains ONLY a secure, expiring
 * link to the report — never raw clinical data or photos in the message body itself. For this demo,
 * the "send" is simulated and logged so the flow can be reviewed end to end without a paid account.
 */
export async function sendReportEmail(params: {
  toEmail: string;
  toName: string;
  patientId: string;
  reportId: string;
  patientName: string;
  reportUrl: string;
  locale: string;
}) {
  const subject = emailSubject(params.patientName, params.locale);
  const body = emailBody(params.patientName, params.reportUrl, params.locale);
  const db = await readDb();
  db.emailLog.unshift({
    id: uuid(),
    toEmail: params.toEmail,
    toName: params.toName,
    patientId: params.patientId,
    reportId: params.reportId,
    subject,
    body,
    sentAt: new Date().toISOString(),
  });
  await writeDb(db);
  return { id: uuid(), subject, body };
}

function emailSubject(patientName: string, locale: string): string {
  const subjects: Record<string, string> = {
    fr: `Santeplis — Nouveau rapport de soins pour ${patientName}`,
    en: `Santeplis — New care report for ${patientName}`,
    es: `Santeplis — Nuevo informe de cuidado para ${patientName}`,
    pt: `Santeplis — Novo relatório de cuidados para ${patientName}`,
  };
  return subjects[locale] || subjects.fr;
}

function emailBody(patientName: string, reportUrl: string, locale: string): string {
  const templates: Record<string, string> = {
    fr: `Bonjour,\n\nUn nouveau rapport de soins pour ${patientName} est disponible. Consultez-le en toute sécurité ici : ${reportUrl}\n\nCe lien est valable 60 jours et nécessite une connexion à votre compte.\n\n— Santeplis`,
    en: `Hello,\n\nA new care report for ${patientName} is ready. View it securely here: ${reportUrl}\n\nThis link is valid for 60 days and requires you to log in to your account.\n\n— Santeplis`,
    es: `Hola,\n\nHay un nuevo informe de cuidado para ${patientName}. Véalo de forma segura aquí: ${reportUrl}\n\nEste enlace es válido por 60 días y requiere iniciar sesión en su cuenta.\n\n— Santeplis`,
    pt: `Olá,\n\nUm novo relatório de cuidados para ${patientName} está pronto. Veja com segurança aqui: ${reportUrl}\n\nEste link é válido por 60 dias e requer login na sua conta.\n\n— Santeplis`,
  };
  return templates[locale] || templates.fr;
}
