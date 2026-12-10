// Google Calendar mentor: izin calendar.events (incremental consent) dan event dengan link Meet (FR-26).
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { env } from "./env.js";
import { AppError } from "./errors.js";

export const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
const API = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

export const calendarCallbackUrl = () =>
  env.GOOGLE_CALENDAR_CALLBACK_URL || env.GOOGLE_CALLBACK_URL.replace(/\/google\/callback\/?$/, "/google/calendar/callback");

const oauth = () => new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, calendarCallbackUrl());

// ---------- Enkripsi refresh token (AES-256-GCM) ----------
const key = () => createHash("sha256").update(`calendar:${env.CALENDAR_TOKEN_KEY || env.JWT_SECRET}`).digest();

export function encryptToken(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

export function decryptToken(stored: string) {
  const [iv, tag, data] = stored.split(".").map((part) => Buffer.from(part, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

// ---------- Izin ----------
export function calendarAuthUrl(state: string, loginHint?: string) {
  return oauth().generateAuthUrl({
    scope: ["openid", "email", CALENDAR_SCOPE],
    include_granted_scopes: true,
    access_type: "offline",
    prompt: "consent", // supaya Google selalu mengirim refresh token
    state,
    login_hint: loginHint,
  });
}

export class CalendarConsentError extends Error {}

/** Tukar kode izin menjadi refresh token + email akun Google yang dipakai. */
export async function exchangeCalendarCode(code: string) {
  const client = oauth();
  const { tokens } = await client.getToken(code);
  const scopes = (tokens.scope ?? "").split(" ");
  if (!scopes.includes(CALENDAR_SCOPE)) throw new CalendarConsentError("scope_missing");
  if (!tokens.refresh_token) throw new CalendarConsentError("no_refresh_token");
  if (!tokens.id_token) throw new CalendarConsentError("no_id_token");
  const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: env.GOOGLE_CLIENT_ID });
  const email = ticket.getPayload()?.email?.toLowerCase();
  if (!email) throw new CalendarConsentError("no_email");
  return { refreshToken: tokens.refresh_token, email };
}

// ---------- Event + Meet ----------
export interface MeetEventInput {
  requestId: string;
  summary: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
}

export interface MeetEvent {
  eventId: string;
  meetUrl: string;
  htmlLink: string | null;
}

export const calendarReconnect = () =>
  new AppError(409, "CALENDAR_RECONNECT", "Izin Google Calendar sudah tidak berlaku. Sambungkan ulang, atau isi link manual.");
const calendarFailed = () =>
  new AppError(502, "CALENDAR_FAILED", "Link Meet belum berhasil dibuat. Coba lagi, atau isi link manual.");

function authed(refreshToken: string) {
  const client = oauth();
  client.setCredentials({ refresh_token: decryptToken(refreshToken) });
  return client;
}

function mapError(err: unknown): never {
  const e = err as { response?: { status?: number; data?: { error?: unknown } }; message?: string };
  const data = e.response?.data?.error;
  if (data === "invalid_grant" || e.message?.includes("invalid_grant") || e.response?.status === 401) throw calendarReconnect();
  console.error("Google Calendar gagal:", e.response?.status, JSON.stringify(e.response?.data ?? e.message));
  throw calendarFailed();
}

type EventBody = { id: string; htmlLink?: string; hangoutLink?: string; conferenceData?: { createRequest?: { status?: { statusCode?: string } }; entryPoints?: { entryPointType: string; uri: string }[] } };
const meetOf = (e: EventBody) => e.hangoutLink ?? e.conferenceData?.entryPoints?.find((p) => p.entryPointType === "video")?.uri ?? null;

// Link palsu yang tetap berbentuk link Meet, untuk tes dan demo tanpa kredensial Google.
function fakeMeet(requestId: string): MeetEvent {
  const h = createHash("sha256").update(requestId).digest();
  const letters = [...h].map((b) => String.fromCharCode(97 + (b % 26))).join("");
  return { eventId: `fake-${requestId}`, meetUrl: `https://meet.google.com/${letters.slice(0, 3)}-${letters.slice(3, 7)}-${letters.slice(7, 10)}`, htmlLink: null };
}

export async function createMeetEvent(refreshToken: string, input: MeetEventInput): Promise<MeetEvent> {
  if (env.CALENDAR_FAKE) return fakeMeet(input.requestId);
  const client = authed(refreshToken);
  try {
    const created = await client.request<EventBody>({
      url: `${API}?conferenceDataVersion=1`,
      method: "POST",
      data: {
        summary: input.summary,
        description: input.description,
        start: { dateTime: input.startsAt.toISOString(), timeZone: "Asia/Jakarta" },
        end: { dateTime: input.endsAt.toISOString(), timeZone: "Asia/Jakarta" },
        conferenceData: { createRequest: { requestId: input.requestId, conferenceSolutionKey: { type: "hangoutsMeet" } } },
        reminders: { useDefault: true },
      },
    });
    let event = created.data;
    // Pembuatan Meet kadang masih "pending"; cek ulang sebentar.
    for (let i = 0; i < 4 && !meetOf(event); i++) {
      await new Promise((r) => setTimeout(r, 750));
      event = (await client.request<EventBody>({ url: `${API}/${encodeURIComponent(event.id)}` })).data;
    }
    const meetUrl = meetOf(event);
    if (!meetUrl) throw new Error(`Meet belum tersedia (${event.conferenceData?.createRequest?.status?.statusCode ?? "?"})`);
    return { eventId: event.id, meetUrl, htmlLink: event.htmlLink ?? null };
  } catch (err) {
    return mapError(err);
  }
}

/** Hapus event (mis. sesi dibatalkan). Gagal tidak menghentikan proses utama. */
export async function deleteMeetEvent(refreshToken: string, eventId: string) {
  if (env.CALENDAR_FAKE || eventId.startsWith("fake-")) return;
  try {
    await authed(refreshToken).request({ url: `${API}/${encodeURIComponent(eventId)}`, method: "DELETE" });
  } catch (err) {
    console.warn("Event Calendar tidak terhapus:", (err as Error).message);
  }
}

export async function revokeCalendar(refreshToken: string) {
  if (env.CALENDAR_FAKE) return;
  try {
    await oauth().revokeToken(decryptToken(refreshToken));
  } catch (err) {
    console.warn("Revoke Calendar gagal:", (err as Error).message);
  }
}
