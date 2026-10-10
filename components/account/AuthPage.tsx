import { Suspense, type ReactNode } from "react";
import AuthForm, { type AuthMode } from "./AuthForm";
import { Eyebrow } from "../SectionHeading";

type AuthPageProps = { mode: AuthMode; title: string; lead: ReactNode; whatsapp: string; notice?: ReactNode };

// Shared frame for login, register and reset: a narrow card, and a reminder that booking needs no account (D-14).
export default function AuthPage({ mode, title, lead, whatsapp, notice }: AuthPageProps) {
  return (
    <section className="page-container max-w-md pt-28 pb-20 sm:pt-32">
      <Eyebrow>حسابي</Eyebrow>
      <h1 className="text-4xl">{title}</h1>
      <p className="mt-3 mb-8 text-sm text-muted-foreground">{lead}</p>
      {notice && <p role="alert" className="-mt-4 mb-6 rounded-field border border-accent/40 bg-accent/10 px-4 py-3 text-sm">{notice}</p>}
      <div className="rounded-card border border-border/70 bg-card p-6 sm:p-8">
        <Suspense>
          <AuthForm mode={mode} whatsapp={whatsapp} />
        </Suspense>
      </div>
    </section>
  );
}
