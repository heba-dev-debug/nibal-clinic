import SectionHeading from "../SectionHeading";

const STEPS = [
  { n: "١", title: "نستمع إليك", text: "نتعرّف على احتياجاتك، ونمنح أسئلتك الوقت والاهتمام." },
  { n: "٢", title: "نفهم ابتسامتك", text: "فحص الأسنان واللثة لفهم حالتك ومناقشة الخيارات المناسبة." },
  { n: "٣", title: "نعتني بالتفاصيل", text: "خطة واضحة وخطوات مدروسة، مع إرشادات للعناية بعد الزيارة." },
];

export default function JourneySteps() {
  return (
    <section id="journey" className="page-container scroll-mt-20 py-16 lg:py-24">
      <SectionHeading
        align="center"
        eyebrow="خطوة بخطوة"
        title="رحلتك إلى ابتسامة مطمئنة"
        lead="من أول حديث، إلى العناية التي تناسبك."
      />
      <ol className="grid gap-9 text-center md:grid-cols-3 md:gap-12">
        {STEPS.map((step) => (
          <li key={step.n}>
            <span className="mx-auto mb-5 grid size-12 place-items-center rounded-full border border-accent/50 text-lg text-accent">
              {step.n}
            </span>
            <h3 className="mb-3 text-2xl">{step.title}</h3>
            <p className="mx-auto max-w-[260px] text-sm leading-[1.9] text-muted-foreground">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
