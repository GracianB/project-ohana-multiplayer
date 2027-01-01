import test from "node:test";
import assert from "node:assert/strict";
import { ROOM_RATE_LIMITS, clientIp, reserveRoomAction } from "../netlify/lib/room-rate-limit.mjs";

// Fake Netlify Blobs store with conditional writes, like room-service tests.
function fakeStore() {
  const data = new Map();
  return {
    data,
    async getWithMetadata(key) {
      const entry = data.get(key);
      return entry ? { data: entry.value, etag: entry.etag } : null;
    },
    async setJSON(key, value, options = {}) {
      const entry = data.get(key);
      if (options.onlyIfNew && entry) return { modified: false };
      if (options.onlyIfMatch && (!entry || entry.etag !== options.onlyIfMatch)) return { modified: false };
      data.set(key, { value, etag: `etag-${Math.random()}` });
      return { modified: true };
    },
  };
}
const T0 = 60_000 * 10_000; // aligned window start

test("límites equivalentes al principal: create 20/min, join 60/min", () => {
  assert.deepEqual({ ...ROOM_RATE_LIMITS }, { create: 20, join: 60 });
});

test("positivo: dentro del presupuesto no lanza y no almacena la IP", async () => {
  const store = fakeStore();
  for (let i = 0; i < 20; i++) await reserveRoomAction(store, "create", "203.0.113.7", T0 + i);
  for (let i = 0; i < 60; i++) await reserveRoomAction(store, "join", "203.0.113.7", T0 + i);
  for (const key of store.data.keys()) assert.ok(!key.includes("203.0.113.7"), `IP en claro en ${key}`);
});

test("negativo: la 21ª create y la 61ª join en la ventana dan 429", async () => {
  const store = fakeStore();
  for (let i = 0; i < 20; i++) await reserveRoomAction(store, "create", "198.51.100.9", T0);
  await assert.rejects(() => reserveRoomAction(store, "create", "198.51.100.9", T0),
    (e) => e.code === "ROOM_RATE_LIMIT" && e.status === 429);
  for (let i = 0; i < 60; i++) await reserveRoomAction(store, "join", "198.51.100.9", T0);
  await assert.rejects(() => reserveRoomAction(store, "join", "198.51.100.9", T0),
    (e) => e.code === "ROOM_RATE_LIMIT" && e.status === 429);
});

test("ventana nueva e IP distinta tienen presupuesto propio; acción desconocida no limita", async () => {
  const store = fakeStore();
  for (let i = 0; i < 20; i++) await reserveRoomAction(store, "create", "192.0.2.1", T0);
  await reserveRoomAction(store, "create", "192.0.2.1", T0 + 60_000); // next window
  await reserveRoomAction(store, "create", "192.0.2.2", T0); // other IP
  await reserveRoomAction(store, "poll", "192.0.2.1", T0); // not rate-limited
});

test("clientIp: primer x-forwarded-for, fallback Netlify, unknown", () => {
  const req = (h) => ({ headers: { get: (k) => h[k] ?? null } });
  assert.equal(clientIp(req({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" })), "203.0.113.7");
  assert.equal(clientIp(req({ "x-nf-client-connection-ip": "198.51.100.9" })), "198.51.100.9");
  assert.equal(clientIp(req({})), "unknown");
});
