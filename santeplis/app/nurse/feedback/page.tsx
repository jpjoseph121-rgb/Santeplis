import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { PLAN_LABELS } from "@/lib/servicePlans";

// Advisor-only — this is where the responses from the public /feedback page land. Nothing here is
// patient data, but it's still gated to OWNER so it stays a business-facing view, not a nurse one.
export default async function FeedbackDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "OWNER") redirect("/nurse/dashboard");

  const db = await readDb();
  const entries = [...db.feedbackEntries].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const avgRating = entries.length ? entries.reduce((sum, e) => sum + e.rating, 0) / entries.length : 0;
  const planCounts = { GOLD: 0, PLATINUM: 0, UNSURE: 0 };
  for (const e of entries) planCounts[e.planInterest]++;

  return (
    <main className="p-4 sm:p-8 max-w-3xl">
      <h1 className="text-2xl font-semibold">Avis des visiteurs</h1>
      <p className="text-sm text-gray-500 mt-1">
        Retours reçus via la page publique{" "}
        <a href="/feedback" target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">
          /feedback
        </a>{" "}
        — partagez ce lien avec vos proches pour recueillir leurs impressions sur la maquette.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
        <Stat label="Réponses" value={String(entries.length)} />
        <Stat label="Note moyenne" value={entries.length ? `${avgRating.toFixed(1)} / 5` : "—"} />
        <Stat label={PLAN_LABELS.GOLD} value={String(planCounts.GOLD)} />
        <Stat label={PLAN_LABELS.PLATINUM} value={String(planCounts.PLATINUM)} />
      </div>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white divide-y">
        {entries.map((e) => (
          <div key={e.id} className="p-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-sm font-medium">{e.name || "Anonyme"}</div>
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                  {"★".repeat(e.rating)}
                  {"☆".repeat(5 - e.rating)}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                  {e.planInterest === "UNSURE" ? "Pas encore décidé(e)" : PLAN_LABELS[e.planInterest]}
                </span>
              </div>
            </div>
            <p className="text-sm text-gray-700 mt-1.5">{e.comments}</p>
            <div className="text-xs text-gray-400 mt-1">
              {new Date(e.createdAt).toLocaleDateString("fr-FR")}
              {e.email && ` · ${e.email}`}
            </div>
          </div>
        ))}
        {!entries.length && (
          <p className="p-4 text-sm text-gray-400">Aucun avis reçu pour le moment — partagez le lien pour commencer.</p>
        )}
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="text-lg font-semibold">{value}</div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  );
}
