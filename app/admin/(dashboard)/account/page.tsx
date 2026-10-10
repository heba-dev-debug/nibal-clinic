import MyAccount from "@/components/admin/MyAccount";
import { isInternalEmail } from "@/lib/auth/login";
import { createClient } from "@/lib/supabase/server";
import { staffOrLogin } from "../access";

// "حسابي": the signed-in staff member's own email and password (any role; no permission needed for your own account).
export default async function AccountPage({ searchParams }: PageProps<"/admin/account">) {
  const [staff, { email: changed }] = await Promise.all([staffOrLogin("/admin/account"), searchParams]);
  const { data } = await (await createClient()).auth.getUser();
  const email = data.user?.email ?? null;
  const pending = data.user?.new_email ?? null;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-3xl">حسابي</h1>
      <MyAccount
        name={staff.name}
        email={email && !isInternalEmail(email) ? email : null}
        pendingEmail={pending}
        justChanged={changed === "changed"}
      />
    </div>
  );
}
