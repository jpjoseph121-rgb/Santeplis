import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { addPaymentMethodForFamily, removePaymentMethod, setBillingAccountStatus } from "@/lib/billingActions";
import { describePaymentMethod, ADDED_VIA_LABELS } from "@/lib/billing";

export default async function PatientBillingPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  // Billing account details are advisor-only — a nurse/caregiver has no route to any family
  // member's payment information, full stop.
  if (user.role !== "OWNER") redirect(`/nurse/patients/${params.id}`);

  const db = await readDb();
  const patient = db.patients.find((p) => p.id === params.id);
  if (!patient) notFound();

  const account = db.billingAccounts.find((a) => a.patientId === patient.id);
  const methods = db.paymentMethods
    .filter((p) => p.patientId === patient.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const links = db.familyLinks.filter((f) => f.patientId === patient.id);
  const familyUsers = links.map((l) => db.users.find((u) => u.id === l.userId)!).filter(Boolean);
  const invoices = db.invoices
    .filter((i) => i.patientId === patient.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <main className="p-4 sm:p-8 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Facturation — {patient.fullName}</h1>
          <p className="text-sm text-gray-500 mt-1">
            Un seul compte de facturation par patient. Plusieurs membres de la famille peuvent y contribuer,
            chacun avec son propre moyen de paiement — jamais visible par les autres membres de la famille ni
            par le personnel soignant.
          </p>
        </div>
        <Link href={`/nurse/patients/${patient.id}`} className="text-sm text-brand-700 hover:underline shrink-0">
          ← Dossier du patient
        </Link>
      </div>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-sm">Statut du compte</h2>
          <span
            className={`text-xs px-2 py-1 rounded-full ${
              account?.status === "CLOSED" ? "bg-gray-100 text-gray-500" : "bg-green-50 text-green-700"
            }`}
          >
            {account?.status === "CLOSED" ? "Clos" : "Actif et facturable"}
          </span>
        </div>
        <p className="text-xs text-gray-400 mt-1">
          Ouvert le {account ? new Date(account.createdAt).toLocaleDateString("fr-FR") : "—"}
          {account?.closedAt && ` · Clos le ${new Date(account.closedAt).toLocaleDateString("fr-FR")}`}
        </p>
        <form action={setBillingAccountStatus} className="mt-3">
          <input type="hidden" name="patientId" value={patient.id} />
          <input type="hidden" name="status" value={account?.status === "CLOSED" ? "ACTIVE" : "CLOSED"} />
          <button className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium hover:bg-gray-50">
            {account?.status === "CLOSED" ? "Réactiver le compte" : "Clore le compte (fin des services)"}
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-3">Moyens de paiement sur ce compte</h2>
        <ul className="text-sm divide-y">
          {methods.map((pm) => {
            const owner = db.users.find((u) => u.id === pm.ownerUserId);
            return (
              <li key={pm.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className={pm.status === "REMOVED" ? "line-through text-gray-400" : ""}>
                    {describePaymentMethod(pm)}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    Appartient à {owner?.name || "—"} · {ADDED_VIA_LABELS[pm.addedVia]}
                  </div>
                </div>
                {pm.status === "ACTIVE" && (
                  <form action={removePaymentMethod}>
                    <input type="hidden" name="paymentMethodId" value={pm.id} />
                    <button className="text-xs text-red-600 hover:underline shrink-0">Retirer</button>
                  </form>
                )}
              </li>
            );
          })}
          {!methods.length && <li className="py-2 text-gray-400">Aucun moyen de paiement enregistré pour ce compte.</li>}
        </ul>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-1">Ajouter un moyen de paiement reçu par téléphone</h2>
        <p className="text-xs text-gray-400 mb-3">
          À utiliser lorsqu'un membre de la famille appelle la conseillère et transmet ses informations de
          paiement de vive voix. Seuls les 4 derniers chiffres de la carte (ou un courriel PayPal masqué) sont
          conservés — jamais un numéro de carte complet.
        </p>
        {familyUsers.length ? (
          <form action={addPaymentMethodForFamily} className="space-y-3">
            <input type="hidden" name="patientId" value={patient.id} />
            <div>
              <label className="text-xs font-medium text-gray-600">Membre de la famille</label>
              <select name="familyUserId" className="mt-1 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm">
                {familyUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Type</label>
              <select name="type" className="mt-1 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm">
                <option value="CARD">Carte bancaire</option>
                <option value="PAYPAL">PayPal</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <MiniField label="Marque (carte)" name="brand" placeholder="Visa, Mastercard…" />
              <MiniField label="4 derniers chiffres (carte)" name="last4" placeholder="4242" maxLength={4} />
              <MiniField label="Mois d'expiration (carte)" name="expMonth" type="number" placeholder="11" />
              <MiniField label="Année d'expiration (carte)" name="expYear" type="number" placeholder="2028" />
              <MiniField label="Nom sur la carte (carte)" name="cardholderName" />
              <MiniField label="Courriel PayPal (PayPal)" name="paypalEmail" type="email" />
            </div>
            <button className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
              Enregistrer ce moyen de paiement
            </button>
          </form>
        ) : (
          <p className="text-sm text-gray-400">Aucun membre de la famille lié à ce patient pour le moment.</p>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-3">Historique des factures</h2>
        <ul className="text-sm divide-y">
          {invoices.map((inv) => {
            const payer = inv.paidByUserId ? db.users.find((u) => u.id === inv.paidByUserId) : undefined;
            return (
              <li key={inv.id} className="py-2 flex items-center justify-between">
                <span>{inv.periodLabel}</span>
                <span className="text-xs text-gray-500">
                  {inv.total.toFixed(2)} $ ·{" "}
                  {inv.status === "PAID" ? `Payée par ${payer?.name || "—"}` : "En attente"}
                </span>
              </li>
            );
          })}
          {!invoices.length && <li className="py-2 text-gray-400">Aucune facture pour le moment.</li>}
        </ul>
      </section>
    </main>
  );
}

function MiniField({
  label,
  name,
  type = "text",
  placeholder,
  maxLength,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  maxLength?: number;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-gray-600">{label}</label>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        maxLength={maxLength}
        className="mt-1 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
      />
    </div>
  );
}
