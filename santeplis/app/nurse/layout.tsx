import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

// Every page under /nurse shows live, per-user data (patient records, invoices, audit logs) — none
// of it should ever be statically prerendered at build time. This also matters specifically for
// Netlify: Netlify Blobs isn't available during the static-build step, only at request time, so
// letting Next.js attempt to prerender these pages causes a MissingBlobsEnvironmentError there.
export const dynamic = "force-dynamic";

export default async function NurseLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "NURSE" && user.role !== "OWNER")) {
    redirect("/login");
  }

  const nav = [
    { href: "/nurse/dashboard", label: "Tableau de bord" },
    { href: "/nurse/calendar", label: "Calendrier" },
    { href: "/nurse/patients", label: "Patients" },
    { href: "/nurse/caregivers", label: "Soignants" },
    { href: "/nurse/stockroom", label: "Entrepôt" },
    { href: "/nurse/billing", label: "Facturation" },
    // Cross-patient message supervision is restricted to the advisor (OWNER) — a nurse only sees
    // her own patients' conversations from the patient page itself.
    ...(user.role === "OWNER" ? [{ href: "/nurse/supervision", label: "Supervision des échanges" }] : []),
    ...(user.role === "OWNER" ? [{ href: "/nurse/feedback", label: "Avis des visiteurs" }] : []),
    { href: "/nurse/audit", label: "Journal d'audit" },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <aside className="w-full lg:w-56 lg:shrink-0 border-b lg:border-b-0 lg:border-r border-gray-200 bg-white flex flex-col">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between gap-3 lg:block">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-brand-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
              S+
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm leading-tight">Santeplis</div>
              <div className="text-[11px] text-gray-400 leading-tight">
                {user.role === "OWNER" ? "Espace conseiller(ère)" : "Espace infirmière"}
              </div>
            </div>
          </div>
          {/* A plain <a>, not <Link> — Link does client-side app-router navigation, which doesn't
              know how to handle a Route Handler's redirect response and ends up downloading it as
              a file instead of navigating. A real browser navigation follows the redirect correctly. */}
          <a
            href="/logout"
            className="lg:hidden shrink-0 text-xs text-gray-500 hover:text-red-600 whitespace-nowrap"
          >
            Se déconnecter
          </a>
        </div>
        <nav className="flex-1 flex gap-1 overflow-x-auto p-3 lg:flex-col lg:gap-0 lg:space-y-1 lg:overflow-visible">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="block rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-700 whitespace-nowrap"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden lg:block p-3 border-t border-gray-100">
          <div className="text-xs text-gray-700 font-medium leading-tight">{user.name}</div>
          <div className="text-[11px] text-gray-400 mb-2 leading-tight">
            {user.role === "OWNER" ? "Conseillère Santeplis" : "Infirmière"}
          </div>
          <a href="/logout" className="block w-full text-left text-sm text-gray-500 hover:text-red-600">
            Se déconnecter
          </a>
        </div>
      </aside>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
