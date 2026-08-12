import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

// Same reasoning as app/nurse/layout.tsx — this is per-user data that must never be prerendered at
// build time, and Netlify Blobs specifically isn't reachable during the static-build step anyway.
export const dynamic = "force-dynamic";

export default async function FamilyLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "FAMILY") {
    redirect("/login");
  }

  const nav = [
    { href: "/family/dashboard", label: "Ma famille" },
    { href: "/family/billing", label: "Facturation" },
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
              <div className="text-[11px] text-gray-400 leading-tight">Portail famille</div>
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
          <div className="text-xs text-gray-500 mb-2">{user.name}</div>
          <a href="/logout" className="block w-full text-left text-sm text-gray-500 hover:text-red-600">
            Se déconnecter
          </a>
        </div>
      </aside>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
