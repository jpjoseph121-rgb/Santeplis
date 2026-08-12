import { readDb } from "@/lib/store";

const ACTION_LABELS: Record<string, string> = {
  LOGIN: "connexion",
  LOGOUT: "déconnexion",
  CREATE_PATIENT: "création du patient",
  SCHEDULE_VISITS: "planification de visites",
  SAVE_VISIT_NOTE: "enregistrement de la liste de vérification de visite",
  ABNORMAL_VITALS_ESCALATION: "alerte — signes vitaux anormaux",
  REFERRAL_RECOMMENDED: "référence recommandée",
  UPDATE_VISIT_STATUS: "mise à jour du statut de la visite",
  GENERATE_REPORT: "génération du rapport",
  SEND_REPORT_EMAIL: "envoi du rapport par courriel",
  CREATE_INVOICE: "création de la facture",
  PAY_INVOICE_MOCK_STRIPE: "paiement de la facture",
  PAY_INVOICE: "paiement de la facture",
  ADD_PAYMENT_METHOD_SELF: "ajout d'un moyen de paiement (en ligne, par la famille)",
  ADD_PAYMENT_METHOD_PHONE: "ajout d'un moyen de paiement (par téléphone, par la conseillère)",
  REMOVE_PAYMENT_METHOD: "retrait d'un moyen de paiement",
  UPDATE_BILLING_ACCOUNT_STATUS: "changement du statut du compte de facturation",
  SEND_MESSAGE: "envoi d'un message",
  ADD_MEDICATION: "ajout d'un médicament",
  VIEW_PATIENT_RECORD: "consultation du dossier patient",
  VIEW_SECURE_REPORT: "consultation du rapport sécurisé",
  ASSIGN_CAREGIVER: "assignation d'un soignant au patient",
  VIEW_MESSAGE_SUPERVISION: "consultation du suivi des échanges (supervision)",
  SEND_REPORT_WHATSAPP: "envoi du rapport par WhatsApp",
  CREATE_CAREGIVER: "ajout d'un nouveau soignant",
  ADD_CAREGIVER_TIME_OFF: "enregistrement d'un congé pour un soignant",
  VIEW_CAREGIVER_PERFORMANCE: "consultation du rapport de performance d'un soignant",
  CREATE_INVENTORY_ITEM: "ajout d'un article au catalogue de l'entrepôt",
  RESTOCK_CENTRAL: "réapprovisionnement du stock central",
  DISTRIBUTE_TO_CAREGIVER: "remise de fournitures au sac d'un soignant",
  RETURN_TO_CENTRAL: "retour de fournitures au stock central",
  RECORD_SUPPLY_USAGE: "utilisation d'une fourniture Santeplis facturée au patient",
  SET_PATIENT_SERVICE_PLAN: "changement du forfait de soins (Or/Platine) d'un patient",
  REQUEST_HOSPITAL_ADMISSION: "demande d'admission hospitalière accélérée (Forfait Platine)",
};

export default async function AuditPage() {
  const db = await readDb();
  const logs = db.auditLogs.slice(0, 100);

  return (
    <main className="p-4 sm:p-8 max-w-4xl">
      <h1 className="text-2xl font-semibold">Journal d'audit</h1>
      <p className="text-sm text-gray-500 mt-1">
        Chaque accès aux données d'un patient est enregistré — qui, quoi, et quand — afin de répondre aux normes
        de traçabilité attendues par les familles de la diaspora.
      </p>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white divide-y">
        {logs.map((l) => (
          <div key={l.id} className="p-3 text-sm flex items-center justify-between">
            <div>
              <span className="font-medium">{l.userName}</span> —{" "}
              {ACTION_LABELS[l.action] || l.action.replaceAll("_", " ").toLowerCase()} ({l.targetType})
            </div>
            <div className="text-xs text-gray-400">{new Date(l.createdAt).toLocaleString("fr-FR")}</div>
          </div>
        ))}
        {!logs.length && <p className="p-4 text-sm text-gray-400">Aucune activité enregistrée pour le moment.</p>}
      </div>
    </main>
  );
}
