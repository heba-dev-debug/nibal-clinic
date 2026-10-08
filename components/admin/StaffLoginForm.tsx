"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../Button";
import { signIn } from "@/lib/actions/account";

const field = "h-12 w-full rounded-field border border-border bg-card px-4 text-[15px] focus:border-primary focus:outline-none";

// The doctor's and staff's login (task 5.1). `live` (the real /admin/login) signs in for real; the dashboard then
// checks the staff row (getStaff). Without it, the preview just opens the dashboard preview.
export default function StaffLoginForm({ next, live = false }: { next: string; live?: boolean }) {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (!live) {
      setPending(true);
      router.push(next);
      return;
    }
    if (login.trim().length < 5 || !password) {
      setMessage("اكتبي رقم الموبايل أو البريد الإلكتروني، وكلمة السر.");
      return;
    }
    setPending(true);
    setMessage("");
    const result = await signIn({ login: login.trim(), password });
    if (!result.ok) {
      setPending(false);
      setMessage(result.error.message);
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <label className="text-sm">
        رقم الموبايل أو البريد الإلكتروني
        <input dir="ltr" autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} className={`${field} mt-2 text-right`} />
      </label>
      <label className="text-sm">
        كلمة السر
        <input type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${field} mt-2`} />
      </label>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
      <Button type="submit" size="lg" arrow pending={pending} className="w-full">
        دخول لوحة التحكم
      </Button>
    </form>
  );
}
