import { Banknote } from "lucide-react";
import { formatMoney } from "./admin-format";
import type { Cashbox as CashboxData } from "@/lib/mocks/admin-tools"; // MOCK until A's getCashbox (#96)

const METHOD = { cash: "نقدًا", card: "بطاقة", transfer: "تحويل", other: "أخرى" } as const;

// Task 5.21: end of the day, how much came in, by method and clinic.
export default function Cashbox({ data }: { data: CashboxData }) {
  return (
    <section className="rounded-card border border-border/70 bg-card p-5">
      <h2 className="mb-4 flex items-center gap-2 font-sans text-sm font-medium">
        <Banknote className="size-4 text-primary" strokeWidth={1.5} aria-hidden />
        صندوق اليوم
      </h2>
      <p className="text-3xl font-medium" dir="ltr"><span className="block text-start">{formatMoney(data.total)}</span></p>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        {data.byMethod.map((m) => (
          <div key={m.method}>
            <dt className="text-xs text-muted-foreground">{METHOD[m.method]}</dt>
            <dd dir="ltr" className="text-start">{formatMoney(m.amount)}</dd>
          </div>
        ))}
        {data.byClinic.map((c) => (
          <div key={c.clinicName}>
            <dt className="text-xs text-muted-foreground">{c.clinicName}</dt>
            <dd dir="ltr" className="text-start">{formatMoney(c.amount)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
