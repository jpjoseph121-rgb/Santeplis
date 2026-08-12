import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

// Checks the live session on every request (to redirect signed-in users straight to their
// dashboard) — never statically prerendered, which also sidesteps Netlify Blobs being unavailable
// during the static-build step.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === "NURSE" || user.role === "OWNER" ? "/nurse/dashboard" : "/family/dashboard");
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
      <div className="max-w-xl">
        <div className="mx-auto mb-6 h-14 w-14 rounded-2xl bg-brand-500 flex items-center justify-center text-white text-2xl font-bold">
          S+
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Santeplis</h1>
        <p className="mt-2 text-gray-600">
          Soins infirmiers à domicile, coordonnés pour les familles proches et lointaines. Démo de la plateforme
          Phase 1.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-brand-500 px-5 py-2.5 text-white font-medium hover:bg-brand-600 transition"
          >
            Se connecter
          </Link>
          <Link
            href="/services"
            className="rounded-lg border border-gray-300 px-5 py-2.5 font-medium hover:bg-gray-50 transition"
          >
            Voir nos forfaits
          </Link>
        </div>
        <p className="mt-6 text-sm">
          <Link href="/feedback" className="text-brand-700 hover:underline font-medium">
            Vous testez cette maquette ? Donnez-nous votre avis →
          </Link>
        </p>
        <p className="mt-6 text-xs text-gray-400">
          Comptes de démonstration — infirmière : marjorie@santeplis.ht · famille : eugene.remy@example.com
          (mot de passe : demo1234)
        </p>
      </div>
    </main>
  );
}
