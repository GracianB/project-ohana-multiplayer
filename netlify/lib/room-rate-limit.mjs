import { createHash } from "node:crypto";
import { RoomError } from "./room-service.mjs";

// Per-IP fixed-window budget for the unauthenticated room actions
// (create/join), mirroring the RTC lease-slot pattern: conditional claims
// on fixed slots bound abuse across cold starts and concurrent instances
// without a racy read/modify/write counter. The IP itself is never stored,
// only a truncated hash inside the slot key.
export const ROOM_RATE_LIMITS = Object.freeze({ create: 20, join: 60 });
const WINDOW_MS = 60000;

const read = (store, key) => store.getWithMetadata(key, { type: "json", consistency: "strong" });
const writeOptions = (entry) => (entry ? { onlyIfMatch: entry.etag } : { onlyIfNew: true });

export function clientIp(request) {
  const forwarded = request?.headers?.get?.("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim() || request?.headers?.get?.("x-nf-client-connection-ip") || "unknown";
}

export async function reserveRoomAction(store, action, ip, now = Date.now()) {
  const limit = ROOM_RATE_LIMITS[action];
  if (!limit) return;
  const window = Math.floor(now / WINDOW_MS);
  const who = createHash("sha256").update(String(ip || "unknown")).digest("hex").slice(0, 16);
  for (let i = 0; i < limit; i++) {
    const key = `rate:${action}:${who}:${i}`;
    const entry = await read(store, key);
    if (entry?.data?.window === window) continue;
    const result = await store.setJSON(key, { window }, writeOptions(entry));
    if (result.modified) return;
  }
  throw new RoomError("ROOM_RATE_LIMIT", "Demasiadas solicitudes. Espera un minuto e inténtalo otra vez.", 429);
}
