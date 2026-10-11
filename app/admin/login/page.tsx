import { redirect } from "next/navigation";

/** Only a dashboard path, so a crafted link can't send the doctor elsewhere after logging in. */
function safeNext(next: string | string[] | undefined): string {
  return typeof next === "string" && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";
}

// Everyone signs in from the site's one login page: patients land on "مواعيدي", the doctor and staff on the
// dashboard (app/(site)/account/page.tsx). This address stays so old links and bookmarks still work.
export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { next } = await searchParams;
  redirect(`/account/login?next=${encodeURIComponent(safeNext(next))}`);
}
