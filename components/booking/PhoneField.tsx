"use client";

// TEMPORARY until A's components/PhoneInput.tsx (D-15, task 1.12). Same idea: the value is always
// "+970591234567" or "+972591234567". Delete this file and use <PhoneInput> when it lands.

const CODES = [
  { code: "+970", label: "فلسطين ‎+970" },
  { code: "+972", label: "‎+972" },
];

/**
 * Arabic-Indic digits (٠-٩, and the Persian ۰-۹) → 0-9, and the invisible direction marks phones add around numbers
 * removed. An Arabic iPhone fills contacts as "+٩٧٠ ٥٩٩ ١٢٣ ٤٥٦".
 */
export function latinDigits(value: string): string {
  return value
    .replace(/\p{Nd}/gu, (d) => {
      const c = d.codePointAt(0)!;
      return c >= 0x06f0 && c <= 0x06f9 ? String(c - 0x06f0) : c >= 0x0660 && c <= 0x0669 ? String(c - 0x0660) : d;
    })
    .replace(/\p{Bidi_Control}/gu, "");
}

/** "0591234567" or "591234567" + "+970" → "+970591234567". Returns null if it doesn't look like a mobile. */
export function toE164(code: string, local: string): string | null {
  const digits = latinDigits(local).replace(/\D/g, "").replace(/^0+/, "");
  return /^5\d{8}$/.test(digits) ? `${code}${digits}` : null;
}

/**
 * A number as it comes from the phone's contacts or AutoFill ("+970 59-123-4567", "00972591234567", "059 123 4567")
 * → the country code and the local part, so the split field fills right. Without a country code it stays as typed.
 */
export function fromAnyPhone(value: string, fallbackCode = "+970"): { code: string; local: string } {
  const digits = latinDigits(value).replace(/[^\d+]/g, "").replace(/^00/, "+");
  const match = CODES.find((c) => digits.startsWith(c.code));
  if (match) return { code: match.code, local: "0" + digits.slice(match.code.length).replace(/^0+/, "") };
  return { code: fallbackCode, local: latinDigits(value) };
}

/** Splits a stored value back for editing. */
export function splitPhone(value: string): { code: string; local: string } {
  const match = CODES.find((c) => value.startsWith(c.code));
  return match ? { code: match.code, local: "0" + value.slice(match.code.length) } : { code: "+970", local: value };
}

type PhoneFieldProps = {
  id: string;
  code: string;
  local: string;
  onChange: (next: { code: string; local: string }) => void;
  invalid?: boolean;
  describedBy?: string;
};

export default function PhoneField({ id, code, local, onChange, invalid, describedBy }: PhoneFieldProps) {
  return (
    <div dir="ltr" className="flex gap-2">
      <select
        aria-label="مقدّمة الدولة"
        value={code}
        onChange={(e) => onChange({ code: e.target.value, local })}
        className="h-12 rounded-field border border-border bg-card px-3 text-[15px]"
      >
        {CODES.map((c) => (
          <option key={c.code} value={c.code}>{c.code}</option>
        ))}
      </select>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        name="tel"
        autoComplete="tel"
        placeholder="059 123 4567"
        value={local}
        // AutoFill and pasted numbers often come whole, with +970/+972: split them
        onChange={(e) => {
          const v = latinDigits(e.target.value);
          onChange(/^\s*(\+|00)/.test(v) ? fromAnyPhone(v, code) : { code, local: v });
        }}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        className="h-12 min-w-0 flex-1 rounded-field border border-border bg-card px-4 text-[15px] focus:border-primary focus:outline-none aria-[invalid=true]:border-destructive"
      />
    </div>
  );
}
