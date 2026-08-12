import Link from "next/link";
import { readDb } from "@/lib/store";
import { PLAN_LABELS } from "@/lib/servicePlans";

export default async function PatientsPage() {
  const db = await readDb();

  return (
    <main className="p-4 sm:p-8 max-w-5xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Patients</h1>
        <Link
          href="/nurse/patients/new"
          className="rounded-lg bg-brand-500 px-4 py-2 text-white text-sm font-medium hover:bg-brand-600"
        >
          + Ajouter un patient
        </Link>
      </div>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white divide-y">
        {db.patients.map((p) => {
          const links = db.familyLinks.filter((f) => f.patientId === p.id);
          return (
            <Link
              key={p.id}
              href={`/nurse/patients/${p.id}`}
              className="flex items-center justify-between p-4 hover:bg-gray-50"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{p.fullName}</span>
                  <span
                    className={`text-[10px] font-medium rounded-full px-1.5 py-0.5 ${
                      p.servicePlan === "PLATINUM" ? "bg-purple-50 text-purple-700" : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {PLAN_LABELS[p.servicePlan]}
                  </span>
                </div>
                <div className="text-xs text-gray-500 mt-0.5">{p.conditions}</div>
              </div>
              <div className="text-right text-xs text-gray-500">
                <div>{p.town}</div>
                <div className="mt-0.5">
                  {links.map((l) => l.country).join(", ")} · {p.monthlyFee} $/mois
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
