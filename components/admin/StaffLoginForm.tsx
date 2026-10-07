"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../Button";

const field = "h-12 w-full rounded-field border border-border bg-card px-4 text-[15px] focus:border-primary focus:outline-none";

// The doctor's and staff's login (task 5.1). In the preview it only opens the dashboard preview;
// A wires the real signIn and the staff check (getStaff) behind /admin/login.
export default function StaffLoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    router.push(next);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <label className="text-sm">
        رقم الموبايل أو البريد الإلكتروني
        <input dir="ltr" autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} className={`${field} mt-2 text-right`} />
      </label>
      <label className="text-sm">
        كلمة السر
        <input type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${field} mt-2`} />
      </label>
      <Button type="submit" size="lg" arrow pending={pending} className="w-full">
        دخول لوحة التحكم
      </Button>
    </form>
  );
}
