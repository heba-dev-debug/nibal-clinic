import { redirect } from "next/navigation";

/** Only a dashboard path, so a crafted link can't send the doctor elsewhere after logging in. */
function safeNext(next: string | string[] | undefined): string {
  return typeof next === "string" && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";
}

// One login for everyone (patients and the doctor): /account/login. This address stays for old bookmarks.
// After signing in, staff go on to the dashboard (`next`); a patient's account gets "no access" there.
export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { next, denied } = await searchParams;
  const params = new URLSearchParams({ next: safeNext(next) });
  if (denied) params.set("denied", "1");
  redirect(`/account/login?${params}`);
}
