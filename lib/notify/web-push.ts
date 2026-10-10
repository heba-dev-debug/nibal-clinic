// Web Push with Web Crypto only (task 3.6, D-26), so it runs the same on Cloudflare Workers and in Node.
// RFC 8291 (message encryption, aes128gcm) and RFC 8292 (VAPID). No imports on purpose: the test runs this file
// directly with Node (`npm run test:push`, supabase/tests/web-push.test.mjs).
//
// Keys: VAPID_PUBLIC_KEY is the raw P-256 public key (65 bytes), VAPID_PRIVATE_KEY the private scalar (32 bytes),
// both base64url, the same format as `npx web-push generate-vapid-keys`.

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type Vapid = { publicKey: string; privateKey: string; subject: string };

const enc = new TextEncoder();

export function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function toB64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

async function hkdf(salt: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, bytes: number) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8));
}

/** RFC 8291: encrypts `payload` for one browser. One record (payload under ~3.9 KB). */
export async function encryptPayload(target: Pick<PushTarget, "p256dh" | "auth">, payload: string, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const receiverPublic = fromB64url(target.p256dh);
  const authSecret = fromB64url(target.auth);
  const receiverKey = await crypto.subtle.importKey("raw", receiverPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const sender = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const senderPublic = new Uint8Array(await crypto.subtle.exportKey("raw", sender.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: receiverKey }, sender.privateKey, 256));

  const ikm = await hkdf(authSecret, shared, concat(enc.encode("WebPush: info\0"), receiverPublic, senderPublic), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);

  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  // the payload, then 0x02: "this is the last record"
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, concat(enc.encode(payload), new Uint8Array([2]))));
  const recordSize = new Uint8Array([0, 0, 16, 0]); // 4096
  return concat(salt, recordSize, new Uint8Array([senderPublic.length]), senderPublic, sealed);
}

/** RFC 8292: the Authorization header that proves the message comes from us. Valid 12 hours. */
export async function vapidAuthorization(endpoint: string, vapid: Vapid, now = Math.floor(Date.now() / 1000)): Promise<string> {
  const pub = fromB64url(vapid.publicKey);
  const jwk: JsonWebKey = {
    kty: "EC", crv: "P-256", d: vapid.privateKey, x: toB64url(pub.slice(1, 33)), y: toB64url(pub.slice(33, 65)), ext: true,
  };
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const part = (o: object) => toB64url(enc.encode(JSON.stringify(o)));
  const unsigned = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: now + 12 * 3600, sub: vapid.subject })}`;
  const signature = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(unsigned)));
  return `vapid t=${unsigned}.${toB64url(signature)}, k=${vapid.publicKey}`;
}

/**
 * Sends one notification. Returns the push service's status: 201 = delivered to the service,
 * 404/410 = this browser unsubscribed (delete it), anything else = try again later.
 */
export async function sendPush(target: PushTarget, payload: string, vapid: Vapid, opts: { ttlSeconds?: number } = {}): Promise<number> {
  const body = await encryptPayload(target, payload);
  const res = await fetch(target.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidAuthorization(target.endpoint, vapid),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(opts.ttlSeconds ?? 24 * 3600),
      Urgency: "high",
    },
    body,
  });
  return res.status;
}
