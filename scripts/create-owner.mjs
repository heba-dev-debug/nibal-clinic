// `npm run staff:owner -- --email clinic@example.com --name "الدكتورة نبال محاسنة"`: makes the dashboard's first
// account, the owner (task 5.1, D-27). Everyone else is added from the dashboard later (5.14).
// Asks for the password here, so it never sits in the shell history. Needs SUPABASE_SECRET_KEY in .env.local (A only).
// There can be one owner only; the database refuses a second one.
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";

const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" } } });
const email = values.email?.trim().toLowerCase();
const name = values.name?.trim();
if (!email || !/^\S+@\S+\.\S+$/.test(email) || !name || name.length < 2) {
  console.error('Usage: npm run staff:owner -- --email clinic@example.com --name "الدكتورة نبال محاسنة"');
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local.");
  process.exit(1);
}

let password = process.env.OWNER_PASSWORD;
if (!password) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  password = await rl.question("Password (12+ characters): ");
  rl.close();
}
if (password.length < 12) {
  console.error("The owner sees medical notes and money: use 12 characters or more.");
  process.exit(1);
}

const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: owner } = await admin.from("staff").select("id").eq("role", "owner").maybeSingle();
if (owner) {
  console.error("There is already an owner. Add the others from the dashboard (Settings → Staff).");
  process.exit(1);
}

// the owner treats patients too: link her to the resident doctor, so manual appointments pick her first
const { data: doctor } = await admin.from("doctors").select("id").eq("is_visiting", false).order("sort").limit(1).maybeSingle();

const { data: created, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
if (error) {
  console.error("Couldn't make the account:", error.message);
  process.exit(1);
}
const staff = await admin.from("staff").insert({ user_id: created.user.id, name, role: "owner", doctor_id: doctor?.id ?? null });
if (staff.error) {
  await admin.auth.admin.deleteUser(created.user.id);
  console.error("Couldn't add the staff row (account removed again):", staff.error.message);
  process.exit(1);
}
console.log(`Done: ${name} <${email}> is the owner. Sign in at /admin/login.`);
