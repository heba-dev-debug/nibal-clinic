import { Suspense, type ReactNode } from "react";
import AuthForm from "./AuthForm";
import { Eyebrow } from "../SectionHeading";

type AuthPageProps = { mode: "login" | "register" | "reset"; title: string; lead: ReactNode; whatsapp: string };

// Shared frame for login, register and reset: a narrow card, and a reminder that booking needs no account (D-14).
export default function AuthPage({ mode, title, lead, whatsapp }: AuthPageProps) {
  return (
    <section className="page-container max-w-md pt-28 pb-20 sm:pt-32">
      <Eyebrow>حسابي</Eyebrow>
      <h1 className="text-4xl">{title}</h1>
      <p className="mt-3 mb-8 text-sm text-muted-foreground">{lead}</p>
      <div className="rounded-card border border-border/70 bg-card p-6 sm:p-8">
        <Suspense>
          <AuthForm mode={mode} whatsapp={whatsapp} />
        </Suspense>
      </div>
    </section>
  );
}
