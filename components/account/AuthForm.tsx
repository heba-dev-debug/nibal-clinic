"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "../Button";
import WhatsAppIcon from "../WhatsAppIcon";
import PhoneField, { toE164 } from "../booking/PhoneField";
import { whatsappUrl } from "../site-links";
import { requestPasswordReset, signIn, signUp, updatePassword } from "@/lib/actions/account";

export type AuthMode = "login" | "register" | "reset" | "new-password";

const field =
  "h-12 w-full rounded-field border border-border bg-card px-4 text-[15px] focus:border-primary focus:outline-none aria-[invalid=true]:border-destructive";

// Task 4.2. onSubmit + useState (not <form action>): React 19 clears the fields after an error otherwise.
// "new-password": after the link in the email (/auth/callback signed them in), they choose a new password.
export default function AuthForm({ mode, whatsapp }: { mode: AuthMode; whatsapp: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [login, setLogin] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState({ code: "+970", local: "" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  function validate() {
    const next: Record<string, string> = {};
    if ((mode === "login" || mode === "reset") && login.trim().length < 5) next.login = "اكتب رقم الموبايل أو البريد الإلكتروني.";
    if (mode === "register") {
      if (name.trim().length < 2) next.name = "اكتب اسمك (حرفان على الأقل).";
      if (!toE164(phone.code, phone.local)) next.phone = "اكتب رقم موبايل صحيح، مثل 0591234567.";
      if (email && !/^\S+@\S+\.\S+$/.test(email)) next.email = "البريد الإلكتروني غير صحيح.";
    }
    if (mode !== "reset" && password.length < 8) next.password = "كلمة السر 8 أحرف على الأقل.";
    if (mode === "new-password" && !next.password && confirm !== password) next.confirm = "كلمتا السر غير متطابقتين.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending || !validate()) return;
    setPending(true);
    setMessage("");
    const result =
      mode === "login"
        ? await signIn({ login: login.trim(), password })
        : mode === "register"
          ? await signUp({ name: name.trim(), phone: toE164(phone.code, phone.local)!, email: email.trim(), password })
          : mode === "reset"
            ? await requestPasswordReset({ login: login.trim() })
            : await updatePassword({ password });
    setPending(false);
    // "forgot password" stays here: the next step is in their email, not on another page
    if (result.ok && mode === "reset") {
      setSent(true);
      return;
    }
    if (result.ok) {
      const next = params.get("next");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/account");
      router.refresh();
    } else {
      setMessage(result.error.message);
    }
  }

  const err = (key: string) =>
    errors[key] && (
      <p id={`auth-${key}-error`} className="mt-1.5 text-xs text-destructive">
        {errors[key]}
      </p>
    );
  const a11y = (key: string) => ({ "aria-invalid": !!errors[key], "aria-describedby": errors[key] ? `auth-${key}-error` : undefined });

  if (sent) {
    return (
      <div role="status" className="rounded-field bg-secondary px-4 py-4 text-sm leading-relaxed">
        بعتنالك رابط على بريدك الإلكتروني. افتحه من نفس الجهاز واختر كلمة سر جديدة.
        <span className="mt-2 block text-xs text-muted-foreground">ما وصلك؟ شوف مجلد الرسائل غير المرغوبة، أو جرّب بعد دقيقة.</span>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {mode === "register" ? (
        <>
          <div>
            <label htmlFor="auth-name" className="mb-2 block text-sm">الاسم الكامل</label>
            <input id="auth-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} {...a11y("name")} />
            {err("name")}
          </div>
          <div>
            <label htmlFor="auth-phone" className="mb-2 block text-sm">رقم الموبايل</label>
            <PhoneField id="auth-phone" code={phone.code} local={phone.local} onChange={setPhone} invalid={!!errors.phone} describedBy={errors.phone ? "auth-phone-error" : undefined} />
            {err("phone")}
          </div>
          <div>
            <label htmlFor="auth-email" className="mb-2 block text-sm">
              البريد الإلكتروني <span className="text-muted-foreground">(اختياري، لاستعادة كلمة السر)</span>
            </label>
            <input id="auth-email" type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${field} text-right`} {...a11y("email")} />
            {err("email")}
          </div>
        </>
      ) : mode === "new-password" ? null : (
        <div>
          <label htmlFor="auth-login" className="mb-2 block text-sm">رقم الموبايل أو البريد الإلكتروني</label>
          <input id="auth-login" dir="ltr" autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} className={`${field} text-right`} {...a11y("login")} />
          {err("login")}
        </div>
      )}

      {mode !== "reset" && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="auth-password" className="text-sm">{mode === "new-password" ? "كلمة السر الجديدة" : "كلمة السر"}</label>
            {mode === "login" && (
              <Link href="/account/reset-password" className="text-xs text-primary hover:underline">
                نسيت كلمة السر؟
              </Link>
            )}
          </div>
          <input
            id="auth-password"
            type="password"
            dir="ltr"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={field}
            {...a11y("password")}
          />
          {err("password")}
        </div>
      )}

      {mode === "new-password" && (
        <div>
          <label htmlFor="auth-confirm" className="mb-2 block text-sm">أعد كتابة كلمة السر</label>
          <input id="auth-confirm" type="password" dir="ltr" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} {...a11y("confirm")} />
          {err("confirm")}
        </div>
      )}

      {message && (
        <div role="alert" className="rounded-field border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
          {message}
          {mode === "reset" && (
            <a href={whatsappUrl(whatsapp, "مرحبًا، نسيت كلمة السر لحسابي في موقع العيادة.")} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center gap-2 font-medium text-primary">
              <WhatsAppIcon className="size-4" />
              تواصل معنا عبر واتساب
            </a>
          )}
        </div>
      )}

      <Button type="submit" size="lg" arrow pending={pending} className="mt-1 w-full">
        {mode === "login" ? "تسجيل الدخول" : mode === "register" ? "إنشاء الحساب" : mode === "reset" ? "أرسل رابط الاستعادة" : "حفظ كلمة السر"}
      </Button>

      {mode !== "new-password" && <p className="text-center text-sm text-muted-foreground">
        {mode === "register" ? (
          <>لديك حساب؟ <Link href="/account/login" className="text-primary hover:underline">سجّل الدخول</Link></>
        ) : (
          <>ليس لديك حساب؟ <Link href="/account/register" className="text-primary hover:underline">أنشئ حسابًا</Link></>
        )}
      </p>}
    </form>
  );
}
