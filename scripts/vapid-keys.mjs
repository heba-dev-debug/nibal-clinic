// `npm run vapid:keys`: makes the Web Push key pair once (task 3.6). Copy the two lines into .env.local and into
// Cloudflare (the private one as a secret). Making new keys later turns off notifications on every phone until
// the doctor presses "فعّل الإشعارات" again.
import { createECDH } from "node:crypto";

const ecdh = createECDH("prime256v1");
ecdh.generateKeys();
const b64url = (b) => b.toString("base64url");
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${b64url(ecdh.getPublicKey())}`);
console.log(`VAPID_PRIVATE_KEY=${b64url(ecdh.getPrivateKey())}`);
