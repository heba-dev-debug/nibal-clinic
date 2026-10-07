import { Activity, Crown, Heart, ShieldCheck, Smile, SmilePlus, Sparkles, Stethoscope, Syringe, type LucideIcon } from "lucide-react";

// Icons a service can use (`ServiceCard.icon`). Add here when the clinic adds a service that needs a new one.
const ICONS: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  "shield-check": ShieldCheck,
  heart: Heart,
  activity: Activity,
  crown: Crown,
  stethoscope: Stethoscope,
  smile: Smile,
  "smile-plus": SmilePlus,
  syringe: Syringe,
};

export default function ServiceIcon({ name, className }: { name: string | null; className?: string }) {
  const Icon = (name && ICONS[name]) || Smile;
  return <Icon className={className} strokeWidth={1.5} aria-hidden />;
}
