"use client";

import { useState, type FormEvent } from "react";
import { CircleCheck, Mail, KeyRound } from "lucide-react";
import { Button } from "../Button";
import PasswordInput from "../PasswordInput";
import { useAdminActions } from "./AdminActions";

const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

// "حسابي" in the dashboard: the doctor changes her own email and password. The email changes only after she opens
// the confirmation link (sent to the new address, and to the old one too while Secure Email Change is on).
export default function MyAccount({ name, email, pendingEmail, justChanged }: {
  name: string;
  email: string | null;
  /** A change waiting for its confirmation link. */
  pendingEmail: string | null;
  /** Back from the confirmation link (?email=changed). */
  justChanged: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      {justChanged && (
        <p role="status" className="flex items-center gap-2 rounded-field bg-secondary px-4 py-3 text-sm">
          <CircleCheck className="size-5 text-primary" strokeWidth={1.5} aria-hidden />
          تمّ التأكيد. {pendingEmail ? "ضايل تأكيد الرابط الثاني على البريد الآخر." : "صار بريدك الجديد هو اللي بتدخلي فيه."}
        </p>
      )}
      <section className="rounded-card border border-border/70 bg-card p-5">
        <p className="text-xs text-muted-foreground">الاسم</p>
        <p className="mt-0.5 text-[15px]">{name}</p>
      </section>
      <EmailForm email={email} pendingEmail={pendingEmail} />
      <PasswordForm />
    </div>
  );
}

function EmailForm({ email, pendingEmail }: { email: string | null; pendingEmail: string | null }) {
  const { changeMyEmail } = useAdminActions();
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState(pendingEmail);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(value.trim())) return setError("البريد الإلكتروني غير صحيح.");
    setPending(true);
    setError("");
    const result = await changeMyEmail({ email: value, back: "/admin/account" });
    setPending(false);
    if (!result.ok) return setError(result.error.message);
    setSentTo(result.data.email);
    setValue("");
  }

  return (
    <form onSubmit={save} noValidate className="rounded-card border border-border/70 bg-card p-5">
      <h2 className="flex items-center gap-2 font-sans text-base font-medium">
        <Mail className="size-4 text-primary" strokeWidth={1.5} aria-hidden />
        البريد الإلكتروني
      </h2>
      <p className="mt-1 text-sm text-muted-foreground" dir="ltr">
        <span className="block text-start">{email ?? "—"}</span>
      </p>
      {sentTo && (
        <p role="status" className="mt-3 rounded-field bg-secondary px-4 py-3 text-sm leading-relaxed">
          بعتنالك رابط تأكيد على <span dir="ltr">{sentTo}</span>، وكمان على بريدك الحالي. افتحي الرابطين، وبعدها بتدخلي بالبريد الجديد.
        </p>
      )}
      <label htmlFor="new-email" className="mt-4 block text-sm">بريد جديد</label>
      <div className="mt-1.5 flex flex-wrap gap-2">
        <input id="new-email" type="email" dir="ltr" autoComplete="email" value={value} onChange={(e) => setValue(e.target.value)} className={`${field} max-w-sm flex-1 text-right`} />
        <Button type="submit" arrow pending={pending}>غيّري البريد</Button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </form>
  );
}

function PasswordForm() {
  const { changeMyPassword } = useAdminActions();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setDone(false);
    // the dashboard holds medical notes and money: longer than a patient's
    if (password.length < 12) return setError("كلمة السر 12 حرفًا على الأقل.");
    if (password !== confirm) return setError("كلمتا السر غير متطابقتين.");
    setPending(true);
    setError("");
    const result = await changeMyPassword({ password });
    setPending(false);
    if (!result.ok) return setError(result.error.message);
    setDone(true);
    setPassword("");
    setConfirm("");
  }

  return (
    <form onSubmit={save} noValidate className="rounded-card border border-border/70 bg-card p-5">
      <h2 className="flex items-center gap-2 font-sans text-base font-medium">
        <KeyRound className="size-4 text-primary" strokeWidth={1.5} aria-hidden />
        كلمة السر
      </h2>
      <div className="mt-4 grid max-w-xl gap-3 sm:grid-cols-2">
        <label className="text-sm">
          كلمة سر جديدة
          <span className="mt-1.5 block"><PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} /></span>
        </label>
        <label className="text-sm">
          أعيدي كتابتها
          <span className="mt-1.5 block"><PasswordInput autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} /></span>
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button type="submit" arrow pending={pending}>غيّري كلمة السر</Button>
        {done && <span role="status" className="text-sm text-primary">تمّ تغيير كلمة السر.</span>}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </form>
  );
}
