import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { getCaregiverStats } from "@/lib/caregiverStats";
import { addCaregiverTimeOff } from "@/lib/actions";
import { distributeToCaregiver } from "@/lib/inventoryActions";
import { logAudit } from "@/lib/audit";

const TIME_OFF_LABELS: Record<string, string> = {
  VACATION: "Congé annuel",
  SICK: "Congé maladie",
  OTHER: "Autre",
};

function formatTenure(days: number): string {
  const years = Math.floor(days / 365);
  const months = Math.floor((days % 365) / 30);
  if (years > 0) return months > 0 ? `${years} an(s) et ${months} mois` : `${years} an(s)`;
  if (months > 0) return `${months} mois`;
  return `${days} jour(s)`;
}

export default async function CaregiverDetailPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "NURSE" && user.id !== params.id) redirect("/nurse/dashboard");

  const db = await readDb();
  const stats = await getCaregiverStats(params.id);
  if (!stats.nurse) notFound();
  const { nurse, profile } = stats;
  const verifier = profile ? db.users.find((u) => u.id === profile.verifiedByUserId) : undefined;
  const isAdvisor = user.role === "OWNER";

  await logAudit(user.id, user.name, "VIEW_CAREGIVER_PERFORMANCE", "User", params.id);

  return (
    <main className="p-4 sm:p-8 max-w-4xl">
      <div className="flex gap-4 items-start">
        {profile && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.photoUrl} alt={nurse.name} className="h-20 w-20 rounded-full object-cover border border-gray-200" />
        )}
        <div>
          <h1 className="text-2xl font-semibold">{nurse.name}</h1>
          {profile && (
            <>
              <p className="text-sm text-gray-600 mt-0.5">{profile.credentialTitle}</p>
              <p className="text-xs text-gray-500 mt-1">
                {profile.school}, promotion {profile.graduationYear} · {profile.yearsExperience} ans d'expérience ·
                Parle {profile.languages.join(", ")}
              </p>
            </>
          )}
          <p className="text-xs text-gray-400 mt-1">
            Membre de l'équipe depuis {formatTenure(stats.tenureDays)}
          </p>
          {profile?.cin && <p className="text-xs text-gray-400 mt-0.5">CIN : {profile.cin}</p>}
        </div>
      </div>

      {profile && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            href={profile.diplomaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs rounded-lg border border-gray-300 px-3 py-1.5 font-medium hover:bg-gray-50"
          >
            Voir le diplôme
          </a>
          {verifier && (
            <span className="text-xs text-brand-700 bg-brand-50 rounded-full px-2.5 py-1">
              Vérifié par {verifier.name} le {new Date(profile.verifiedAt).toLocaleDateString("fr-FR")}
            </span>
          )}
        </div>
      )}
      {profile?.bio && <p className="text-sm text-gray-600 mt-3">{profile.bio}</p>}

      <h2 className="text-sm font-semibold text-gray-500 mt-8 mb-3">Rapport de performance</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Visites effectuées" value={stats.visitsCompleted} />
        <StatCard label="Visites manquées" value={stats.visitsMissed} />
        <StatCard label="Taux d'achèvement" value={`${stats.completionRate}%`} />
        <StatCard label="Liste de vérification (moyenne)" value={`${stats.avgChecklistCompletion}%`} />
        <StatCard label="Patients actifs" value={stats.activePatientsCount} />
        <StatCard label="Revenu généré (payé)" value={`${stats.revenueGenerated.toFixed(0)} $`} />
        <StatCard label="Factures en attente" value={stats.outstandingInvoicesCount} />
        <StatCard label="Escalades / références" value={`${stats.escalationsCount} / ${stats.referralsCount}`} />
      </div>
      <p className="text-[11px] text-gray-400 mt-2">
        Le revenu généré correspond aux factures payées des patients actuellement assignés à ce soignant ; il ne
        tient pas compte des changements d'assignation passés.
      </p>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-3">Patients assignés ({stats.assignedPatients.length})</h2>
        <ul className="text-sm text-gray-700 divide-y">
          {stats.assignedPatients.map((p) => (
            <li key={p.id} className="py-2">
              {p.fullName} <span className="text-xs text-gray-400">— {p.town}</span>
            </li>
          ))}
          {!stats.assignedPatients.length && <li className="py-2 text-gray-400">Aucun patient assigné pour le moment.</li>}
        </ul>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Sac de soins</h2>
          <a href="/nurse/stockroom" className="text-xs text-brand-700 hover:underline">
            Voir l'entrepôt →
          </a>
        </div>
        <ul className="text-sm divide-y">
          {db.caregiverStock
            .filter((c) => c.nurseId === nurse.id && c.quantity > 0)
            .map((c) => {
              const item = db.inventoryItems.find((i) => i.id === c.itemId);
              if (!item) return null;
              return (
                <li key={c.id} className="py-2 flex items-center justify-between">
                  <span>{item.name}</span>
                  <span className="text-xs text-gray-500">
                    {c.quantity} {item.unit}(s){item.durable ? " · réutilisable" : ""}
                  </span>
                </li>
              );
            })}
          {!db.caregiverStock.some((c) => c.nurseId === nurse.id && c.quantity > 0) && (
            <li className="py-2 text-gray-400">Sac vide pour le moment.</li>
          )}
        </ul>

        {isAdvisor && (
          <form action={distributeToCaregiver} className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-3 gap-2">
            <input type="hidden" name="nurseId" value={nurse.id} />
            <select name="itemId" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm col-span-2 sm:col-span-1">
              {db.inventoryItems.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
            <input type="number" name="quantity" min={1} defaultValue={1} className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
            <button className="rounded-lg border border-gray-300 py-1.5 text-sm font-medium hover:bg-gray-50">
              + Remettre au sac
            </button>
          </form>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Congés</h2>
          <span className="text-xs text-gray-500">{stats.timeOffDays} jour(s) au total</span>
        </div>
        <ul className="text-sm divide-y">
          {stats.timeOffEntries.map((t) => {
            const upcoming = new Date(t.endDate).getTime() >= Date.now();
            return (
              <li key={t.id} className="py-2 flex items-center justify-between">
                <div>
                  <span className="font-medium">{TIME_OFF_LABELS[t.type] || t.type}</span>{" "}
                  <span className="text-xs text-gray-500">
                    {new Date(t.startDate).toLocaleDateString("fr-FR")} – {new Date(t.endDate).toLocaleDateString("fr-FR")}
                  </span>
                  {t.note && <div className="text-xs text-gray-400">{t.note}</div>}
                </div>
                {upcoming && (
                  <span className="text-xs text-amber-700 bg-amber-50 rounded-full px-2 py-0.5">À venir</span>
                )}
              </li>
            );
          })}
          {!stats.timeOffEntries.length && <li className="py-2 text-gray-400">Aucun congé enregistré.</li>}
        </ul>

        {isAdvisor && (
          <form action={addCaregiverTimeOff} className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input type="hidden" name="nurseId" value={nurse.id} />
            <select name="type" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" defaultValue="VACATION">
              <option value="VACATION">Congé annuel</option>
              <option value="SICK">Congé maladie</option>
              <option value="OTHER">Autre</option>
            </select>
            <input type="date" name="startDate" required className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
            <input type="date" name="endDate" required className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
            <input name="note" placeholder="Note (optionnel)" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
            <button className="col-span-2 sm:col-span-4 mt-1 rounded-lg border border-gray-300 py-1.5 text-sm font-medium hover:bg-gray-50">
              + Enregistrer un congé
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="text-lg font-semibold">{value}</div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  );
}
