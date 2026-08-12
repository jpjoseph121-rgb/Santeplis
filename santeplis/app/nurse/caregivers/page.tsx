import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { assignCaregiver } from "@/lib/actions";

export default async function CaregiversPage() {
  const user = await getCurrentUser();
  const db = await readDb();
  const nurses = db.users.filter((u) => u.role === "NURSE");
  const isAdvisor = user?.role === "OWNER";

  return (
    <main className="p-4 sm:p-8 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Soignants</h1>
          <p className="text-sm text-gray-500 mt-1">
            Chaque soignant est vérifié par un(e) conseiller(ère) Santeplis avant d'être assigné à un patient — la
            famille à l'étranger peut consulter ces mêmes informations depuis le portail famille.
          </p>
        </div>
        {isAdvisor && (
          <Link
            href="/nurse/caregivers/new"
            className="shrink-0 rounded-lg bg-brand-500 px-4 py-2 text-white text-sm font-medium hover:bg-brand-600"
          >
            + Ajouter un soignant
          </Link>
        )}
      </div>

      <div className="mt-6 grid md:grid-cols-2 gap-4">
        {nurses.map((n) => {
          const profile = db.caregiverProfiles.find((c) => c.userId === n.id);
          const verifier = profile ? db.users.find((u) => u.id === profile.verifiedByUserId) : undefined;
          const assignedPatients = db.patients.filter((p) => p.nurseId === n.id);
          return (
            <div key={n.id} className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex gap-4">
                {profile && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.photoUrl} alt={n.name} className="h-16 w-16 rounded-full object-cover shrink-0" />
                )}
                <div className="min-w-0">
                  <Link href={`/nurse/caregivers/${n.id}`} className="font-semibold hover:underline">
                    {n.name}
                  </Link>
                  {profile && <div className="text-xs text-gray-500">{profile.credentialTitle}</div>}
                  {profile && (
                    <div className="text-xs text-gray-400 mt-0.5">
                      {profile.school}, promotion {profile.graduationYear} · {profile.yearsExperience} ans d'expérience
                    </div>
                  )}
                </div>
              </div>

              {profile && (
                <>
                  <p className="text-sm text-gray-600 mt-3">{profile.bio}</p>
                  <div className="text-xs text-gray-500 mt-2">
                    N° de licence : <span className="font-medium text-gray-700">{profile.licenseNumber}</span>
                  </div>
                  {profile.cin && (
                    <div className="text-xs text-gray-500">
                      CIN : <span className="font-medium text-gray-700">{profile.cin}</span>
                    </div>
                  )}
                  <div className="text-xs text-gray-500">Langues : {profile.languages.join(", ")}</div>
                  <div className="flex items-center gap-2 mt-3">
                    <a
                      href={profile.diplomaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs rounded-lg border border-gray-300 px-3 py-1.5 font-medium hover:bg-gray-50"
                    >
                      Voir le diplôme
                    </a>
                    {verifier && (
                      <span className="text-xs text-brand-700 bg-brand-50 rounded-full px-2 py-1">
                        Vérifié par {verifier.name} le {new Date(profile.verifiedAt).toLocaleDateString("fr-FR")}
                      </span>
                    )}
                  </div>
                </>
              )}

              <div className="mt-4 pt-3 border-t border-gray-100">
                <div className="flex items-center justify-between mb-1">
                  <div className="text-xs font-medium text-gray-500">
                    Patients assignés ({assignedPatients.length})
                  </div>
                  <Link href={`/nurse/caregivers/${n.id}`} className="text-xs text-brand-700 hover:underline">
                    Rapport de performance →
                  </Link>
                </div>
                <ul className="text-sm text-gray-700 space-y-0.5">
                  {assignedPatients.map((p) => (
                    <li key={p.id}>{p.fullName}</li>
                  ))}
                  {!assignedPatients.length && <li className="text-gray-400">Aucun patient assigné pour le moment.</li>}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      <section className="mt-8 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-1">Assignation des soignants</h2>
        <p className="text-xs text-gray-500 mb-4">
          {isAdvisor
            ? "En tant que conseiller(ère), vous pouvez assigner ou réassigner le soignant responsable de chaque patient."
            : "Seul(e) un(e) conseiller(ère) Santeplis peut modifier l'assignation d'un soignant."}
        </p>
        <div className="divide-y">
          {db.patients.map((p) => {
            const currentNurse = db.users.find((u) => u.id === p.nurseId);
            const advisor = p.assignedByAdvisorId ? db.users.find((u) => u.id === p.assignedByAdvisorId) : undefined;
            return (
              <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium">{p.fullName}</div>
                  <div className="text-xs text-gray-400">
                    Actuellement : {currentNurse?.name || "—"}
                    {advisor && p.assignedAt && (
                      <> · assigné par {advisor.name} le {new Date(p.assignedAt).toLocaleDateString("fr-FR")}</>
                    )}
                  </div>
                </div>
                {isAdvisor ? (
                  <form action={assignCaregiver} className="flex items-center gap-2">
                    <input type="hidden" name="patientId" value={p.id} />
                    <select
                      name="nurseId"
                      defaultValue={p.nurseId}
                      className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                    >
                      {nurses.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.name}
                        </option>
                      ))}
                    </select>
                    <button className="rounded-lg bg-brand-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600">
                      Assigner
                    </button>
                  </form>
                ) : (
                  <span className="text-xs text-gray-400">—</span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
