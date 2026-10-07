import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Heart, ShieldCheck } from "lucide-react";
import { Eyebrow } from "../SectionHeading";

export default function AboutSection({ name }: { name: string }) {
  return (
    <section id="about" className="scroll-mt-20 bg-secondary py-16 lg:py-22">
      <div className="page-container grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <figure>
          <Image
            src="/images/clinic-reception.webp"
            alt="منطقة الاستقبال في العيادة"
            width={1200}
            height={1008}
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="aspect-[6/5] w-full rounded-card object-cover"
          />
          <figcaption className="mt-3 text-xs text-muted-foreground">مساحة للراحة. عناية للابتسامة.</figcaption>
        </figure>

        <div>
          <Eyebrow>روح العيادة</Eyebrow>
          <h2 className="text-3xl sm:text-4xl">
            أكثر من عناية بالأسنان،
            <br />
            اهتمام بك أنت.
          </h2>
          <p className="mt-5 text-[15px] leading-[2.1] text-muted-foreground">
            نعرف أن زيارة طبيب الأسنان قد تحمل بعض القلق. لذلك نؤمن بأن العناية الجيدة تبدأ بالاستماع، وبأن كل ابتسامة تستحق وقتها واهتمامها.
          </p>
          <p className="mt-4 text-[15px] leading-[2.1] text-muted-foreground">
            في عيادة {name}، نضع راحتك في قلب التجربة، من الحديث الأول إلى فهم خيارات العلاج وخطواته.
          </p>
          <ul className="mt-7 flex flex-wrap gap-x-8 gap-y-3 border-y border-border py-5 text-sm">
            <li className="flex items-center gap-2">
              <Heart className="size-4 text-primary" strokeWidth={1.5} aria-hidden />
              اهتمام شخصي
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" strokeWidth={1.5} aria-hidden />
              خطوات واضحة
            </li>
          </ul>
          <Link href="#journey" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary">
            تعرّف على رحلتك معنا
            <ArrowLeft className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
