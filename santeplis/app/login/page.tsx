import Link from "next/link";
import LoginForm from "./LoginForm";

export default function LoginPage({ searchParams }: { searchParams: { returnTo?: string } }) {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-brand-500 flex items-center justify-center text-white text-xl font-bold">
            S+
          </div>
          <h1 className="text-xl font-semibold">Connexion à Santeplis</h1>
          <p className="text-sm text-gray-500 mt-1">
            Les comptes infirmière et famille utilisent la même connexion sécurisée.
          </p>
        </div>
        <LoginForm returnTo={searchParams.returnTo} />
        <p className="mt-4 text-center text-xs space-x-3">
          <Link href="/services" className="text-brand-700 hover:underline">
            Voir nos forfaits Or et Platine
          </Link>
          <span className="text-gray-300">·</span>
          <Link href="/feedback" className="text-brand-700 hover:underline">
            Donner votre avis
          </Link>
        </p>
        <p className="mt-6 text-center text-xs text-gray-400">
          Comptes de démonstration (mot de passe : demo1234)
          <br />
          Infirmières : marjorie@santeplis.ht · roseline@santeplis.ht
          <br />
          Conseillère Santeplis (assigne les soignants et supervise les échanges) : nadine@santeplis.ht
          <br />
          Famille : eugene.remy@example.com · nadege.joseph@example.fr · carlos.duval@example.cl
        </p>
      </div>
    </main>
  );
}
