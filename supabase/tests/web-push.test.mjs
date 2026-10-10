// `npm run test:push` (task 3.6): lib/notify/web-push.ts against Node's own crypto, no push service needed.
// A "browser" decrypts what we send (RFC 8291, receiver side, written here independently), and Node checks the
// VAPID signature (RFC 8292). If either drifts, the doctor's phone would get nothing, so this catches it here.
import crypto from "node:crypto";
import { encryptPayload, fromB64url, toB64url, vapidAuthorization } from "../../lib/notify/web-push.ts";

let pass = 0, fail = 0;
const expect = (name, ok) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (ok) pass++;
  else fail++;
};

const hkdf = (salt, ikm, info, len) => Buffer.from(crypto.hkdfSync("sha256", ikm, salt, info, len));

/** What the browser does with an aes128gcm push: one record, padding delimiter 0x02. */
function browserDecrypt(body, browser, authSecret) {
  const salt = body.subarray(0, 16);
  const keyIdLen = body[20];
  const senderPublic = body.subarray(21, 21 + keyIdLen);
  const sealed = body.subarray(21 + keyIdLen);
  const shared = browser.computeSecret(senderPublic);
  const ikm = hkdf(authSecret, shared, Buffer.concat([Buffer.from("WebPush: info\0"), browser.getPublicKey(), senderPublic]), 32);
  const cek = hkdf(salt, ikm, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdf(salt, ikm, Buffer.from("Content-Encoding: nonce\0"), 12);
  const decipher = crypto.createDecipheriv("aes-128-gcm", cek, nonce);
  decipher.setAuthTag(sealed.subarray(sealed.length - 16));
  const plain = Buffer.concat([decipher.update(sealed.subarray(0, sealed.length - 16)), decipher.final()]);
  return { text: plain.subarray(0, plain.lastIndexOf(2)).toString(), delimiter: plain.at(-1), recordSize: body.readUInt32BE(16) };
}

const browser = crypto.createECDH("prime256v1");
browser.generateKeys();
const auth = crypto.randomBytes(16);
const target = { p256dh: toB64url(browser.getPublicKey()), auth: toB64url(auth) };
const message = JSON.stringify({ title: "طلب موعد جديد · #1024", body: "الخميس 15 أكتوبر، 9:30 ص · عيادة المغيّر", url: "/admin/requests" });

const body = Buffer.from(await encryptPayload(target, message));
const got = browserDecrypt(body, browser, auth);
expect("the browser decrypts the Arabic message exactly", got.text === message);
expect("one record, marked as the last (0x02), record size 4096", got.delimiter === 2 && got.recordSize === 4096);
expect("the header carries a 65-byte sender key", body[20] === 65);
const again = Buffer.from(await encryptPayload(target, message));
expect("every message gets a fresh salt and key", !again.subarray(0, 86).equals(body.subarray(0, 86)));

let wrongKeyFails = false;
try {
  const other = crypto.createECDH("prime256v1");
  other.generateKeys();
  browserDecrypt(body, other, auth);
} catch {
  wrongKeyFails = true;
}
expect("another browser can't read it", wrongKeyFails);

const server = crypto.createECDH("prime256v1");
server.generateKeys();
const vapid = { publicKey: toB64url(server.getPublicKey()), privateKey: toB64url(server.getPrivateKey()), subject: "mailto:clinic@example.com" };
const now = 1_800_000_000;
const header = await vapidAuthorization("https://fcm.googleapis.com/fcm/send/abc123", vapid, now);
const jwt = header.match(/^vapid t=([^,]+), k=(.+)$/);
expect("the header has the form 'vapid t=…, k=…'", !!jwt && jwt[2] === vapid.publicKey);
const [h, p, s] = jwt[1].split(".");
const pub = fromB64url(vapid.publicKey);
const key = crypto.createPublicKey({ key: { kty: "EC", crv: "P-256", x: toB64url(pub.slice(1, 33)), y: toB64url(pub.slice(33)) }, format: "jwk" });
expect("Node accepts the ES256 signature", crypto.verify("sha256", Buffer.from(`${h}.${p}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(fromB64url(s))));
const claims = JSON.parse(Buffer.from(fromB64url(p)).toString());
expect("aud is the push service's origin, sub the clinic, exp 12 hours", claims.aud === "https://fcm.googleapis.com"
  && claims.sub === vapid.subject && claims.exp === now + 12 * 3600);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
