// The clinic's name and mark wherever the code writes them (page titles, the installed app, WhatsApp texts).
// Dr. Nibal's site is the default and needs nothing set. Another copy of the system (the demo clinic, or a clinic
// that buys it) sets NEXT_PUBLIC_BRAND_* when it is built (.github/workflows/deploy-demo.yml).
// Each variable is written out in full so Next.js can put its value into the browser code.

export const BRAND = {
  /** Short name for page titles: "طلب موعد | نبال محاسنة" */
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "نبال محاسنة",
  /** The doctor, in full: "الدكتورة نبال محاسنة" */
  doctor: process.env.NEXT_PUBLIC_BRAND_DOCTOR || "الدكتورة نبال محاسنة",
  /** The doctor, short, for the staff: "اطلبيها من الدكتورة نبال" */
  doctorShort: process.env.NEXT_PUBLIC_BRAND_DOCTOR_SHORT || "الدكتورة نبال",
  /** The clinic, in full: "عيادة الدكتورة نبال محاسنة" */
  clinic: process.env.NEXT_PUBLIC_BRAND_CLINIC || "عيادة الدكتورة نبال محاسنة",
  /** The installed app's short name */
  app: process.env.NEXT_PUBLIC_BRAND_APP || "عيادة نبال",
  /** Where, for the site's description: "في جنين: دير أبو ضعيف والمغيّر" */
  place: process.env.NEXT_PUBLIC_BRAND_PLACE || "في جنين: دير أبو ضعيف والمغيّر",
  /** The mark next to the name (dark and light versions) and the app icons' folder */
  logo: process.env.NEXT_PUBLIC_BRAND_LOGO || "/brand/logo-mark.svg",
  logoLight: process.env.NEXT_PUBLIC_BRAND_LOGO_LIGHT || "/brand/logo-mark-light.svg",
  icons: process.env.NEXT_PUBLIC_BRAND_ICONS || "/icons",
};

/** A page title: "طلب موعد | نبال محاسنة" */
export const titled = (page: string) => `${page} | ${BRAND.name}`;
