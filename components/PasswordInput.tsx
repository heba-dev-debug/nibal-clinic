"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

// A password field with an eye button to show what was typed. `className` styles the input, like a plain <input>.
export default function PasswordInput({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [shown, setShown] = useState(false);
  // the icon shows the field's state: crossed out while hidden, open while shown
  const Icon = shown ? Eye : EyeOff;
  return (
    <div className="relative" dir="ltr">
      <input {...props} type={shown ? "text" : "password"} dir="ltr" className={`${className} pr-11`} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "إخفاء كلمة السر" : "إظهار كلمة السر"}
        aria-pressed={shown}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:text-primary focus-visible:outline-none"
      >
        <Icon className="size-4" strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
}
