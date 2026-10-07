"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../Button";
import { BOOK_HREF, BOOKING_CONTACT_KEY } from "../site-links";

// The design's "طلب موعد" card. It sends nothing to the server: it keeps the name and phone
// in sessionStorage (never in the URL) and opens /book, where the patient picks a clinic and a time (D-22, D-30).
export default function QuickRequestForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (name.trim().length < 2) next.name = "اكتب اسمك (حرفان على الأقل).";
    if (phone.replace(/\D/g, "").length < 9) next.phone = "اكتب رقم هاتف صحيح للتواصل.";
    setErrors(next);
    if (next.name || next.phone) return;

    try {
      sessionStorage.setItem(BOOKING_CONTACT_KEY, JSON.stringify({ name: name.trim(), phone: phone.trim() }));
    } catch {
      // Private mode: the booking page will just ask again.
    }
    router.push(BOOK_HREF);
  }

  const field =
    "mt-2 h-12 w-full rounded-field border border-transparent bg-primary-foreground/90 px-4 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none";

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-card border border-primary-foreground/10 bg-primary-foreground/5 p-6 sm:p-8">
      <h3 className="mb-6 text-2xl">طلب موعد</h3>

      <label htmlFor="qr-name" className="text-sm opacity-85">الاسم الكامل</label>
      <input
        id="qr-name"
        name="name"
        autoComplete="name"
        placeholder="كيف نناديك؟"
        value={name}
        onChange={(e) => setName(e.target.value)}
        aria-invalid={!!errors.name}
        aria-describedby={errors.name ? "qr-name-error" : undefined}
        className={field}
      />
      {errors.name && <p id="qr-name-error" className="mt-1.5 text-xs text-accent-light">{errors.name}</p>}

      <label htmlFor="qr-phone" className="mt-5 block text-sm opacity-85">رقم الهاتف</label>
      <input
        id="qr-phone"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        dir="ltr"
        placeholder="رقم للتواصل"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        aria-invalid={!!errors.phone}
        aria-describedby={errors.phone ? "qr-phone-error" : undefined}
        className={`${field} text-right placeholder:text-right`}
      />
      {errors.phone && <p id="qr-phone-error" className="mt-1.5 text-xs text-accent-light">{errors.phone}</p>}

      <Button type="submit" variant="light" arrow className="mt-7">
        إرسال الطلب
      </Button>
      <p className="mt-4 text-xs opacity-70">في الخطوة التالية تختار العيادة والخدمة والوقت المناسب، وتؤكّد الدكتورة طلبك.</p>
    </form>
  );
}
