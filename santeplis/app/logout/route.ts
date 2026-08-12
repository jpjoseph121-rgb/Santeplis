import { NextResponse } from "next/server";
import { getCurrentUser, clearSessionCookie } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

// Same reason every other data-touching route in this app sets this: Netlify Blobs isn't reachable
// during the static-build step, only at request time. Route Handlers aren't always auto-detected as
// dynamic the way pages/layouts are (even though this one uses cookies() indirectly through
// getCurrentUser), so without this flag the build can freeze it as static and it then throws at
// request time when it tries to reach Blobs — which is exactly the 500 seen after the last deploy.
export const dynamic = "force-dynamic";

// Logout as a plain Route Handler rather than a form-bound Server Action.
//
// The previous version cleared the session cookie and called redirect() in the same Server Action,
// which is a well-documented fragile combination on non-Vercel Next.js adapters (including
// opennextjs-netlify, the plugin this app deploys with on Netlify): the special "redirect while
// also mutating cookies" response has to be relayed through the adapter's own Server Action
// forwarding protocol, and that's exactly the part that isn't fully compatible everywhere. A Route
// Handler returning a genuine HTTP redirect sidesteps that protocol entirely — it's just a normal
// page navigation to /logout that responds with a standard 307 redirect, which every host
// (Netlify, Render, Vercel, or your own laptop) handles identically.
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (user) await logAudit(user.id, user.name, "LOGOUT", "User", user.id);
  await clearSessionCookie();

  // Deliberately NOT `new URL("/login", request.url)` — that was the bug. The app's start command
  // binds the server to an explicit host (`next start -H 0.0.0.0`, required so Render's and other
  // hosts' proxies can reach the container), and with an explicit -H set, Next.js builds
  // `request.url`'s origin from that literal bind address instead of the hostname the visitor's
  // browser actually connected to. That's why the redirect pointed at http://0.0.0.0:<port>/login —
  // an address no browser can open — even though the site itself loaded fine at its real address.
  // Reading the host/protocol straight from the incoming request's headers sidesteps the bug: Render
  // (and Netlify, and any other reverse-proxy host) sets x-forwarded-host/x-forwarded-proto to the
  // real public address, and a plain browser request sets a normal Host header, so this works
  // identically on localhost, Render, and Netlify.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "localhost:3000";
  const protocol = request.headers.get("x-forwarded-proto") ?? "http";
  return NextResponse.redirect(`${protocol}://${host}/login`);
}
