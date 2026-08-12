import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { logAudit } from "@/lib/audit";

// Advisor-only oversight view: every message ever exchanged between a nurse and a family member,
// across every patient, in one place — so a supervisor can spot a tone, a missed question, or a
// commitment made to a family without having to open each patient's page individually.
export default async function SupervisionPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "OWNER") redirect("/nurse/dashboard");

  const db = await readDb();
  await logAudit(user.id, user.name, "VIEW_MESSAGE_SUPERVISION", "User", user.id);

  const messages = [...db.messages].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <main className="p-4 sm:p-8 max-w-4xl">
      <h1 className="text-2xl font-semibold">Supervision des échanges</h1>
      <p className="text-sm text-gray-500 mt-1">
        Vue d'ensemble, réservée aux conseiller(ère)s, de toutes les conversations entre les soignants et les
        familles — à des fins de supervision de la qualité du service, pas de gestion au quotidien.
      </p>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white divide-y">
        {messages.map((m) => {
          const patient = db.patients.find((p) => p.id === m.patientId);
          return (
            <div key={m.id} className="p-4 text-sm">
              <div className="flex items-center justify-between">
                <div>
                  <span
                    className={`font-medium ${
                      m.senderRole === "NURSE" ? "text-brand-700" : "text-gray-800"
                    }`}
                  >
                    {m.senderName}
                  </span>{" "}
                  <span className="text-xs text-gray-400">
                    ({m.senderRole === "NURSE" ? "soignant" : "famille"})
                  </span>
                  {patient && (
                    <>
                      {" "}
                      →{" "}
                      <Link href={`/nurse/patients/${patient.id}`} className="text-xs text-gray-500 hover:underline">
                        {patient.fullName}
                      </Link>
                    </>
                  )}
                </div>
                <span className="text-xs text-gray-400">{new Date(m.createdAt).toLocaleString("fr-FR")}</span>
              </div>
              <p className="text-gray-700 mt-1">{m.body}</p>
            </div>
          );
        })}
        {!messages.length && <p className="p-4 text-sm text-gray-400">Aucun échange enregistré pour le moment.</p>}
      </div>
    </main>
  );
}
