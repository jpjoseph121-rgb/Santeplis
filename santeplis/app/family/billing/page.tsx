import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { addPaymentMethodSelf, removePaymentMethod, payInvoiceWithMethod } from "@/lib/billingActions";
import { describePaymentMethod } from "@/lib/billing";

export default async function FamilyBillingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const db = await readDb();
  const links = db.familyLinks.filter((f) => f.userId === user.id);
  const patientIds = [...new Set(links.map((l) => l.patientId))];

  return (
    <main className="p-4 sm:p-8 max-w-3xl">
      <h1 className="text-2xl font-semibold">Facturation</h1>
      <p className="text-sm text-gray-500 mt-1">
        Abonnement de soins mensuel plus les fournitures utilisées pendant les visites. Santeplis ne conserve
        jamais un numéro de carte complet — seulement les 4 derniers chiffres, comme le ferait un vrai
        processeur de paiement — et vos moyens de paiement ne sont visibles que par vous.
      </p>

      {patientIds.map((patientId) => {
        const patient = db.patients.find((p) => p.id === patientId);
        if (!patient) return null;
        const account = db.billingAccounts.find((a) => a.patientId === patientId);
        const myMethods = db.paymentMethods.filter(
          (p) => p.patientId === patientId && p.ownerUserId === user.id && p.status === "ACTIVE"
        );
        const otherPayers = db.familyLinks
          .filter((f) => f.patientId === patientId && f.userId !== user.id)
          .map((f) => {
            const u = db.users.find((x) => x.id === f.userId);
            const hasMethod = db.paymentMethods.some(
              (p) => p.patientId === patientId && p.ownerUserId === f.userId && p.status === "ACTIVE"
            );
            return { name: u?.name || "—", hasMethod };
          });
        const invoices = db.invoices
          .filter((i) => i.patientId === patientId)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        return (
          <section key={patientId} className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{patient.fullName}</h2>
              {account?.status === "CLOSED" && (
                <span className="text-xs text-gray-500 bg-gray-100 rounded-full px-2 py-1">Compte clos</span>
              )}
            </div>

            <div className="mt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Vos moyens de paiement</h3>
              <ul className="text-sm divide-y">
                {myMethods.map((pm) => (
                  <li key={pm.id} className="py-2 flex items-center justify-between">
                    <span>{describePaymentMethod(pm)}</span>
                    <form action={removePaymentMethod}>
                      <input type="hidden" name="paymentMethodId" value={pm.id} />
                      <button className="text-xs text-red-600 hover:underline">Retirer</button>
                    </form>
                  </li>
                ))}
                {!myMethods.length && <li className="py-2 text-gray-400">Vous n'avez pas encore de moyen de paiement enregistré.</li>}
              </ul>
              {otherPayers.length > 0 && (
                <p className="text-xs text-gray-400 mt-2">
                  Ce compte est partagé : {otherPayers.map((o) => `${o.name} (${o.hasMethod ? "moyen de paiement actif" : "aucun moyen de paiement"})`).join(", ")}.
                  Pour votre sécurité, les détails de paiement de chaque membre de la famille restent privés.
                </p>
              )}
            </div>

            <form action={addPaymentMethodSelf} className="mt-4 pt-4 border-t border-gray-100 space-y-3">
              <input type="hidden" name="patientId" value={patientId} />
              <h3 className="text-sm font-medium text-gray-700">Ajouter un moyen de paiement</h3>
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
              <p className="text-[11px] text-gray-400">
                Remplissez uniquement les champs correspondant au type choisi ci-dessus.
              </p>
              <button className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
                Enregistrer ce moyen de paiement
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-gray-100 divide-y">
              {invoices.map((inv) => (
                <div key={inv.id} className="py-3 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <div className="text-sm font-medium">{inv.periodLabel}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      Base {inv.baseFee} $
                      {inv.supplyItems.length > 0 && ` + ${inv.supplyItems.map((i) => `${i.label} ${i.amount} $`).join(", ")}`}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5">Échéance le {new Date(inv.dueDate).toLocaleDateString("fr-FR")}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold mb-1">{inv.total.toFixed(2)} $</div>
                    {inv.status === "PAID" ? (
                      <span className="text-xs text-green-700 bg-green-50 rounded-full px-2 py-1">
                        Payée le {inv.paidAt && new Date(inv.paidAt).toLocaleDateString("fr-FR")}
                        {inv.paidByUserId === user.id ? " (par vous)" : ""}
                      </span>
                    ) : myMethods.length > 0 ? (
                      <form action={payInvoiceWithMethod} className="flex items-center gap-2">
                        <input type="hidden" name="invoiceId" value={inv.id} />
                        <select name="paymentMethodId" className="rounded-lg border border-gray-300 px-2 py-1 text-xs">
                          {myMethods.map((pm) => (
                            <option key={pm.id} value={pm.id}>
                              {describePaymentMethod(pm)}
                            </option>
                          ))}
                        </select>
                        <button className="text-xs rounded-lg bg-brand-500 text-white px-3 py-1.5 font-medium hover:bg-brand-600">
                          Payer
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs text-gray-400">Ajoutez un moyen de paiement ci-dessus pour payer</span>
                    )}
                  </div>
                </div>
              ))}
              {!invoices.length && <p className="py-3 text-sm text-gray-400">Aucune facture pour le moment.</p>}
            </div>
          </section>
        );
      })}
      {!patientIds.length && <p className="mt-6 text-sm text-gray-400">Aucun patient lié à votre compte.</p>}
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
