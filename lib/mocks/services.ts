// MOCK until #25 and #80 — replace with getServices() from @/lib/queries
// The first three come from the home design; the rest are samples. The doctor enters the real list and prices
// from the dashboard (D-17), so prices stay hidden here ("السعر بعد الكشف").
import type { ServiceCard, ServiceDetail } from "./types";

export const mockServices: ServiceCard[] = [
  {
    id: "s1",
    slug: "whitening",
    name: { ar: "تبييض وتجميل الابتسامة" },
    category: "التجميل",
    icon: "sparkles",
    shortDescription:
      "عناية بتناسق ابتسامتك ولون أسنانك، مع خيارات تُناقش وفق احتياجاتك للوصول إلى مظهر طبيعي.",
    durationMin: 60,
    priceFrom: null,
    showPrice: false,
    clinicIds: ["c1", "c2"],
  },
  {
    id: "s2",
    slug: "cleaning",
    name: { ar: "تنظيف وعناية وقائية" },
    category: "الوقاية",
    icon: "shield-check",
    shortDescription:
      "الفحص الدوري والتنظيف يساعدان على الحفاظ على صحة الأسنان واللثة واكتشاف المشكلات مبكرًا.",
    durationMin: 30,
    priceFrom: null,
    showPrice: false,
    clinicIds: ["c1", "c2"],
  },
  {
    id: "s3",
    slug: "fillings-gums",
    name: { ar: "حشوات وعناية باللثة" },
    category: "العلاج",
    icon: "heart",
    shortDescription:
      "العناية بالتسوّس ومشكلات اللثة تبدأ بفحص دقيق، ثم خطة علاجية تناسب حالة أسنانك.",
    durationMin: 45,
    priceFrom: null,
    showPrice: false,
    clinicIds: ["c1", "c2"],
  },
  {
    id: "s4",
    slug: "root-canal",
    name: { ar: "علاج العصب" },
    category: "العلاج",
    icon: "activity",
    shortDescription: "علاج دقيق يحافظ على السنّ الطبيعي ويخفّف الألم، بخطوات واضحة ومريحة.",
    durationMin: 60,
    priceFrom: null,
    showPrice: false,
    clinicIds: ["c1"],
  },
  {
    id: "s5",
    slug: "crowns-bridges",
    name: { ar: "التلبيس والجسور" },
    category: "التجميل",
    icon: "crown",
    shortDescription: "تعويض الأسنان المتضرّرة أو المفقودة بمظهر طبيعي ووظيفة مريحة.",
    durationMin: 60,
    priceFrom: null,
    showPrice: false,
    clinicIds: ["c1", "c2"],
  },
  {
    id: "s6",
    slug: "checkup",
    name: { ar: "الفحص والاستشارة" },
    category: "الوقاية",
    icon: "stethoscope",
    shortDescription: "فحص شامل للأسنان واللثة، ومناقشة الخيارات المناسبة لك قبل أي علاج.",
    durationMin: 20,
    priceFrom: null,
    showPrice: false,
    clinicIds: ["c1", "c2"],
  },
  {
    id: "s7",
    slug: "orthodontics",
    name: { ar: "تقويم الأسنان" },
    category: "التقويم",
    icon: "smile-plus",
    shortDescription: "تقويم لتنظيم الأسنان وتحسين الإطباق، مع أخصائية التقويم في أيام زيارتها للعيادة.",
    durationMin: 30,
    priceFrom: null,
    showPrice: false,
    clinicIds: ["c1", "c2"],
  },
  {
    id: "s8",
    slug: "skin-boosters",
    name: { ar: "إبر النضارة" },
    category: "تجميل الوجه",
    icon: "syringe",
    shortDescription: "جلسات لنضارة البشرة وترطيبها، بعد تقييم بسيط لاحتياجاتك.",
    durationMin: 30,
    priceFrom: null,
    showPrice: false,
    clinicIds: ["c1"],
  },
];

export async function getServices(opts: { clinicId?: string } = {}): Promise<ServiceCard[]> {
  return opts.clinicId ? mockServices.filter((s) => s.clinicIds.includes(opts.clinicId!)) : mockServices;
}

// Longer text for /services/[slug] (sample until the clinic writes its own).
const descriptions: Record<string, string> = {
  whitening:
    "نبدأ بفحص الأسنان واللثة للتأكد من أن التبييض مناسب لك، ثم نشرح الخيارات المتاحة والنتيجة المتوقعة بوضوح. الهدف ابتسامة أفتح بمظهر طبيعي، مع إرشادات للحفاظ على النتيجة بعد الجلسة.",
  cleaning:
    "تنظيف لطيف يزيل الجير والتصبغات السطحية، مع فحص دوري يساعد على اكتشاف أي مشكلة مبكرًا. ننصح به كل ستة أشهر تقريبًا، ونعطيك نصائح بسيطة للعناية اليومية في البيت.",
  "fillings-gums":
    "نفحص التسوّس ومشكلات اللثة بدقة، ثم نضع خطة علاجية تناسب حالتك. الحشوات بلون الأسنان الطبيعي، والعناية باللثة تبدأ بتنظيف عميق ومتابعة منتظمة.",
  "root-canal":
    "عندما يصل التسوّس إلى العصب، يساعد علاج العصب على إزالة الألم والحفاظ على السنّ الطبيعي. نشرح كل خطوة قبل البدء، وقد يحتاج العلاج إلى أكثر من جلسة حسب الحالة.",
  "crowns-bridges":
    "التلبيس يحمي السنّ الضعيف ويعيد شكله، والجسور تعوّض الأسنان المفقودة. نختار الشكل واللون ليتناسقا مع ابتسامتك، ونتابع معك حتى تشعر بالراحة.",
  orthodontics:
    "تقويم الأسنان يتابعه أخصائية تقويم تزور العيادة في أيام محددة. في الزيارة الأولى تقييم ووضع خطة، ثم مواعيد متابعة منتظمة في أيام زيارتها.",
  "skin-boosters":
    "جلسات حقن خفيفة لترطيب البشرة ونضارتها، تبدأ بتقييم بسيط ونقاش النتيجة المتوقعة، مع إرشادات بعد الجلسة.",
  checkup:
    "زيارة أولى نتعرّف فيها على احتياجاتك، نفحص الأسنان واللثة، ونناقش الخيارات المناسبة وخطوات العلاج وتكلفتها التقريبية قبل أي إجراء.",
};

export async function getService(slug: string): Promise<ServiceDetail | null> {
  const service = mockServices.find((s) => s.slug === slug);
  return service ? { ...service, description: descriptions[slug] ?? service.shortDescription } : null;
}
