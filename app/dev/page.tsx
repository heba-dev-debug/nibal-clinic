import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = { title: "جولة في الموقع", robots: { index: false } };

type Step = { href: string; title: string; try: string };

const PATIENT: Step[] = [
  { href: "/", title: "الصفحة الرئيسية", try: "انزلي للأسفل: الخدمات، عياداتنا، من نحن، رحلتك، وزر «شوف حالاتنا». والفوتر فيه واتساب واتصال." },
  { href: "/services/orthodontics", title: "صفحة خدمة التقويم", try: "شوفي أيام زيارة أخصائية التقويم، واكبسي «احجز هذه الخدمة»." },
  { href: "/book", title: "طلب موعد", try: "اختاري العيادة ← الخدمة ← اليوم (الأيام المسكّرة مكتوب عليها مغلق) ← الوقت ← معلوماتك ← إرسال." },
  { href: "/account", title: "مواعيدي (المريض)", try: "الوقت المقترح فوق: «موافق» أو «بدي وقت ثاني». وجرّبي إلغاء موعد وإضافة للتقويم." },
  { href: "/cases", title: "حالاتنا بالصور", try: "اسحبي على الصورة بين قبل وبعد، وفلتري حسب النوع. وعلى الرئيسية في شريط صغير بيوصل لهون." },
  { href: "/book/proposal/demo", title: "رابط الوقت المقترح", try: "هاد الرابط اللي بيوصل المريض على واتساب لما الدكتورة تقترح وقت ثاني." },
  { href: "/a/demo", title: "رابط الموعد الخاص (بدون حساب)", try: "بيوصل بآخر كل رسالة واتساب: الموعد، أضف للتقويم، وإلغاء. وجرّبي /a/demo-proposed و /a/demo-cancelled." },
];

const DOCTOR: Step[] = [
  { href: "/dev/doctor-login", title: "دخول الدكتورة", try: "أي قيم بتفتح اللوحة (معاينة)." },
  { href: "/dev/admin-preview", title: "الرئيسية و«يومي»", try: "اكبسي «وصل» ثم «خلص» وسجّلي كم دفع. وبدّلي بين العيادتين من فوق." },
  { href: "/dev/admin-preview/requests", title: "طلبات الحجز", try: "اقبلي طلب وشوفي الرسالة الجاهزة، أو اقترحي وقت ثاني، أو ارفضي." },
  { href: "/dev/admin-preview", title: "+ موعد (اللي حجز بالتلفون)", try: "زر «+ موعد» (أو الدائرة الخضراء على الموبايل): ابحثي عن مريض أو ضيفي جديد ← الخدمة ← الوقت." },
  { href: "/dev/admin-preview/calendar", title: "التقويم", try: "يوم، أسبوع، شهر. اكبسي على موعد: غيّري حالته، أو «إلغاء الموعد» مع سبب، أو «حذف» إذا انضاف بالغلط." },
  { href: "/dev/admin-preview/patients/p2", title: "ملف مريض", try: "التكلفة والمدفوع والمتبقي، معاينة جديدة، وتسجيل دفعة." },
  { href: "/dev/admin-preview/reminders", title: "تذكير مواعيد بكرة", try: "«أرسل» لكل مريض، والعدّاد بيتحرك." },
  { href: "/dev/admin-preview/close", title: "إغلاق يوم أو وقت", try: "سكّري يوم، وشوفي المواعيد المتأثرة ورسائلها. وبعدها افتحي الموقع: الإعلان ظاهر فوق." },
  { href: "/dev/admin-preview/finance", title: "المالية", try: "صندوق اليوم، الإيرادات والمصاريف، والمستحقات مع رسالة تذكير." },
  { href: "/dev/admin-preview/cases", title: "حالاتنا (قبل وبعد)", try: "«حالة جديدة»: صورة قبل وصورة بعد (من الجهاز أو الكاميرا)، النوع، والموافقة. احفظي وافتحي /cases بالموقع." },
  { href: "/dev/admin-preview/settings", title: "الإعدادات", try: "الخدمات والأسعار (ضيفي «إبر النضارة» أو عدّلي سعر)، الأطباء الزائرين وأيامهم، محتوى الموقع، الدوام، الموظفين." },
];

function StepList({ steps, start }: { steps: Step[]; start: number }) {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((s, i) => (
        <li key={`${s.href}-${i}`}>
          <Link href={s.href} className="group flex items-start gap-4 rounded-card border border-border/70 bg-card p-5 transition-colors hover:border-primary/40">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-accent/50 text-sm text-accent">{start + i}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">{s.title}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{s.try}</span>
              <span className="mt-1 block text-xs text-muted-foreground/70" dir="ltr">{s.href}</span>
            </span>
            <ArrowLeft className="mt-1 size-4 text-primary transition-transform group-hover:-translate-x-1" aria-hidden />
          </Link>
        </li>
      ))}
    </ol>
  );
}

// Development only: a guided tour of the whole flow, patient side then doctor side, on mock data.
export default function DevTour() {
  return (
    <main className="page-container max-w-3xl py-16">
      <div className="mb-10 flex items-center gap-4">
        <Image src="/brand/logo-mark.svg" alt="" width={56} height={56} />
        <div>
          <h1 className="text-3xl">جولة في الموقع</h1>
          <p className="text-sm text-muted-foreground">كل السيناريو بالترتيب، على بيانات تجريبية. ما في إشي بينحفظ فعليًا لحد ما يجهز الباك إند.</p>
        </div>
      </div>

      <h2 className="mb-4 text-2xl">جهة المريض</h2>
      <StepList steps={PATIENT} start={1} />

      <h2 className="mt-12 mb-4 text-2xl">جهة الدكتورة</h2>
      <StepList steps={DOCTOR} start={PATIENT.length + 1} />
    </main>
  );
}
