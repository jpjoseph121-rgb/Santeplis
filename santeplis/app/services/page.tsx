import Link from "next/link";
import {
  PLAN_PRICING,
  PLAN_LABELS,
  GOLD_FEATURES,
  PLATINUM_FEATURES,
  ENHANCEMENT_IDEAS,
  HOSPITAL_PARTNER_NAME,
} from "@/lib/servicePlans";

// Public, unauthenticated — a family deciding whether to sign up for Santeplis should be able to
// read exactly what each plan includes, and how they differ, before ever creating an account.
export default function ServicesPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
        <div className="text-center max-w-2xl mx-auto">
          <div className="mx-auto mb-5 h-12 w-12 rounded-2xl bg-brand-500 flex items-center justify-center text-white text-xl font-bold">
            S+
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Nos forfaits de soins</h1>
          <p className="mt-3 text-gray-600">
            Deux façons de veiller sur un proche en Haïti, pensées pour une famille qui suit les soins depuis
            l'étranger — un compte de facturation unique par patient, une conseillère qui supervise chaque
            échange, et un choix clair entre deux niveaux de service.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mt-10">
          <PlanCard
            tier="GOLD"
            tagline="L'essentiel d'un suivi infirmier fiable et vérifié."
            features={GOLD_FEATURES}
          />
          <PlanCard
            tier="PLATINUM"
            tagline={`Le forfait Or, plus l'accès prioritaire à ${HOSPITAL_PARTNER_NAME} et une ligne d'urgence permanente.`}
            features={PLATINUM_FEATURES}
            highlighted
          />
        </div>

        <section className="mt-12 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Comment fonctionne l'admission accélérée (Forfait Platine)</h2>
          <ol className="mt-4 space-y-3 text-sm text-gray-700 list-decimal list-inside">
            <li>Le soignant constate, pendant une visite, un signe préoccupant qui dépasse ce qui peut être géré à domicile.</li>
            <li>
              Il déclenche directement, depuis le dossier du patient, une demande d'admission auprès de{" "}
              {HOSPITAL_PARTNER_NAME}.
            </li>
            <li>La conseillère et la famille sont notifiées immédiatement, avec le motif exact de la demande.</li>
            <li>Le patient est pris en charge en priorité, sans que la famille à l'étranger ait à intervenir elle-même.</li>
          </ol>
          <p className="text-xs text-gray-400 mt-4">
            En dehors des visites programmées, la ligne d'urgence 24/7 du Forfait Platine permet aussi de joindre
            une conseillère ou un soignant de garde à tout moment.
          </p>
          <div className="mt-4 rounded-xl bg-purple-50 border border-purple-100 px-4 py-3">
            <p className="text-xs text-purple-800">
              <strong>Fournitures et frais :</strong> toute fourniture Santeplis utilisée pour stabiliser le patient
              avant son transfert est fournie gratuitement. Une fois le patient admis, les frais facturés par
              l'hôpital demeurent entièrement à la charge de la famille — Santeplis ne couvre que le service de
              soins à domicile, pas les soins hospitaliers eux-mêmes.
            </p>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Ce que nous envisageons ensuite</h2>
          <p className="text-sm text-gray-500 mt-1">
            Une feuille de route transparente — ces idées ne sont pas encore actives, mais évaluées pour
            renforcer chaque forfait.
          </p>
          <div className="grid sm:grid-cols-2 gap-3 mt-5">
            {ENHANCEMENT_IDEAS.map((idea) => (
              <div key={idea.title} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-medium">{idea.title}</h3>
                  <span
                    className={`text-[10px] shrink-0 rounded-full px-2 py-0.5 font-medium ${
                      idea.tier === "PLATINUM"
                        ? "bg-purple-50 text-purple-700"
                        : idea.tier === "GOLD"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-brand-50 text-brand-700"
                    }`}
                  >
                    {idea.tier === "BOTH" ? "Les deux forfaits" : PLAN_LABELS[idea.tier]}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1.5">{idea.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="text-center mt-10">
          <Link
            href="/login"
            className="inline-block rounded-lg bg-brand-500 px-6 py-2.5 text-white font-medium hover:bg-brand-600 transition"
          >
            Se connecter à mon compte
          </Link>
          <p className="mt-3 text-xs text-gray-400">
            Pas encore de compte ? Contactez une conseillère Santeplis pour souscrire au forfait de votre choix.
          </p>
        </div>
      </div>
    </main>
  );
}

function PlanCard({
  tier,
  tagline,
  features,
  highlighted,
}: {
  tier: "GOLD" | "PLATINUM";
  tagline: string;
  features: { title: string; detail: string }[];
  highlighted?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-6 sm:p-8 border ${
        highlighted ? "border-brand-500 bg-white shadow-lg shadow-brand-500/10" : "border-gray-200 bg-white"
      }`}
    >
      {highlighted && (
        <span className="inline-block mb-3 text-[11px] font-semibold uppercase tracking-wide text-brand-700 bg-brand-50 rounded-full px-2.5 py-1">
          Recommandé pour les situations à risque
        </span>
      )}
      <h2 className="text-lg font-semibold">{PLAN_LABELS[tier]}</h2>
      <p className="text-sm text-gray-500 mt-1">{tagline}</p>
      <div className="mt-4 flex items-baseline gap-1">
        <span className="text-3xl font-semibold">{PLAN_PRICING[tier]} $</span>
        <span className="text-sm text-gray-400">/ mois, par patient</span>
      </div>
      <ul className="mt-6 space-y-3">
        {features.map((f) => (
          <li key={f.title} className="flex gap-2.5 text-sm">
            <span className={`mt-0.5 shrink-0 ${highlighted ? "text-brand-600" : "text-gray-400"}`}>✓</span>
            <div>
              <div className="font-medium text-gray-800">{f.title}</div>
              <div className="text-xs text-gray-500 mt-0.5">{f.detail}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
