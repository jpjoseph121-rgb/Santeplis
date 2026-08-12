import Link from "next/link";
import { submitFeedback } from "@/lib/actions";

// Public, unauthenticated — this is the page friends land on to try the mockup and react to it.
// No account, no patient data involved.
export default function FeedbackPage({ searchParams }: { searchParams: { sent?: string } }) {
  const sent = searchParams.sent === "1";

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-6">
          <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-brand-500 flex items-center justify-center text-white text-xl font-bold">
            S+
          </div>
          <h1 className="text-2xl font-semibold">Donnez votre avis sur Santeplis</h1>
          <p className="text-sm text-gray-500 mt-2">
            Cette version est une maquette de démonstration. Vos impressions — sur les forfaits, les prix, ou
            l'expérience en général — nous aident directement à l'améliorer avant le lancement.
          </p>
        </div>

        {sent ? (
          <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
            <p className="text-green-800 font-medium">Merci beaucoup pour votre retour !</p>
            <p className="text-sm text-green-700 mt-1">Votre commentaire a bien été enregistré.</p>
            <Link href="/" className="inline-block mt-4 text-sm text-brand-700 hover:underline">
              Retour à l'accueil
            </Link>
          </div>
        ) : (
          <form action={submitFeedback} className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Votre nom (optionnel)</label>
                <input name="name" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Votre courriel (optionnel)</label>
                <input name="email" type="email" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Après avoir consulté{" "}
                <Link href="/services" target="_blank" className="text-brand-700 hover:underline">
                  nos forfaits
                </Link>
                , lequel vous semble le plus adapté ?
              </label>
              <select name="planInterest" defaultValue="UNSURE" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                <option value="GOLD">Forfait Or</option>
                <option value="PLATINUM">Forfait Platine</option>
                <option value="UNSURE">Pas encore décidé(e)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Note globale de cette première version
              </label>
              <div className="flex gap-4">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className="flex items-center gap-1 text-sm">
                    <input type="radio" name="rating" value={n} defaultChecked={n === 4} required />
                    {n}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Vos commentaires</label>
              <textarea
                name="comments"
                rows={4}
                required
                placeholder="Qu'avez-vous aimé ? Qu'est-ce qui manque ou pourrait être amélioré ?"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <button className="w-full rounded-lg bg-brand-500 py-2.5 text-white font-medium hover:bg-brand-600">
              Envoyer mon avis
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
