// MOCK until #25 and #80 — replace with getServices() from @/lib/queries
// The first three come from the home design; the rest are sample data until the clinic sends its list (−1.2).
import type { ServiceCard } from "./types";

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
    priceFrom: 100,
    showPrice: true,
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
    priceFrom: 50,
    showPrice: true,
    clinicIds: ["c1", "c2"],
  },
];

export async function getServices(opts: { clinicId?: string } = {}): Promise<ServiceCard[]> {
  return opts.clinicId ? mockServices.filter((s) => s.clinicIds.includes(opts.clinicId!)) : mockServices;
}
