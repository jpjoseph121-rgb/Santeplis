import crypto from "crypto";
import { cookies } from "next/headers";
import { readDb } from "./store";
import type { Role, User } from "./types";
import { logAudit } from "./audit";

const SESSION_COOKIE = "santeplis_session";
const SECRET = process.env.SESSION_SECRET || "santeplis-demo-secret-change-in-production";

interface SessionPayload {
  userId: string;
  role: Role;
  otpVerified: boolean;
  exp: number;
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
}

export function createSessionToken(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = sign(body);
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  if (sign(body) !== sig) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getCurrentUser(): Promise<User | null> {
  const session = await getSession();
  if (!session) return null;
  const db = await readDb();
  return db.users.find((u) => u.id === session.userId) || null;
}

export async function setSessionCookie(userId: string, role: Role, otpVerified: boolean) {
  const store = await cookies();
  const token = createSessionToken({
    userId,
    role,
    otpVerified,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12h session
  });
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function requireRole(role: Role): Promise<User> {
  const user = await getCurrentUser();
  if (!user || user.role !== role) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

// One-time-passcode simulation: in production this would be sent via SMS or email.
// For the demo, the "code" is deterministic and displayed on-screen so the flow can be exercised
// without a real SMS/email provider account.
export function generateDemoOtp(email: string): string {
  const hash = crypto.createHash("sha256").update(email + new Date().toDateString()).digest("hex");
  return hash.slice(0, 6).replace(/[a-f]/gi, (c) => String(c.charCodeAt(0) % 10));
}

export async function assertPatientAccess(userId: string, role: Role, patientId: string): Promise<boolean> {
  const db = await readDb();
  if (role === "NURSE" || role === "OWNER") {
    const patient = db.patients.find((p) => p.id === patientId);
    return !!patient;
  }
  if (role === "FAMILY") {
    return db.familyLinks.some((f) => f.userId === userId && f.patientId === patientId);
  }
  return false;
}

export { SESSION_COOKIE };
