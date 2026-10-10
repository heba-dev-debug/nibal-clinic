"use client";

import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { Button, ButtonLink } from "../Button";
import { formatDate, formatTime } from "../format";
import { BOOK_HREF } from "../site-links";
import { respondToMyProposal, respondToProposal } from "@/lib/actions/account";

type ProposalResponseProps = {
  /** From a link (no account): the token in it. Signed in ("مواعيدي"): the appointment id instead. */
  token?: string;
  appointmentId?: string;
  clinicName: string;
  requestedStartsAt: string;
  proposedStartsAt: string;
};

// Task 3.8 (R-2): the doctor proposed another time. The new time is the hero; one tap to agree.
export default function ProposalResponse({ token, appointmentId, clinicName, requestedStartsAt, proposedStartsAt }: ProposalResponseProps) {
  const [pending, setPending] = useState<"accept" | "decline" | null>(null);
  const [state, setState] = useState<"open" | "accepted" | "declined">("open");
  const [error, setError] = useState("");

  async function answer(accept: boolean) {
    setPending(accept ? "accept" : "decline");
    setError("");
    const result = appointmentId ? await respondToMyProposal({ id: appointmentId, accept }) : await respondToProposal({ token: token ?? "", accept });
    setPending(null);
    if (result.ok) setState(result.data.state);
    else setError(result.error.message);
  }

  if (state === "accepted") {
    return (
      <p className="flex items-center gap-2 rounded-field bg-secondary px-4 py-3 text-sm">
        <CircleCheck className="size-5 text-primary" strokeWidth={1.5} aria-hidden />
        تمّ تأكيد موعدك: {formatDate(proposedStartsAt)}، {formatTime(proposedStartsAt)}.
      </p>
    );
  }

  if (state === "declined") {
    return (
      <div className="rounded-field bg-muted px-4 py-4 text-sm">
        <p>لا مشكلة. اختر وقتًا آخر يناسبك، وتراجعه الدكتورة من جديد.</p>
        <ButtonLink href={BOOK_HREF} arrow className="mt-4">
          اختر وقتًا آخر
        </ButtonLink>
      </div>
    );
  }

  return (
    <div>
      <p className="text-xs text-muted-foreground">
        الوقت الذي طلبته: <s>{formatDate(requestedStartsAt)}، {formatTime(requestedStartsAt)}</s>
      </p>
      <p className="mt-3 text-xs text-accent">الوقت المقترح في {clinicName}</p>
      <p className="mt-1 font-display text-2xl sm:text-3xl">
        {formatDate(proposedStartsAt)}، {formatTime(proposedStartsAt)}
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button arrow pending={pending === "accept"} disabled={pending !== null} onClick={() => answer(true)}>
          موافق على هذا الوقت
        </Button>
        <Button variant="outline" pending={pending === "decline"} disabled={pending !== null} onClick={() => answer(false)}>
          بدي وقت ثاني
        </Button>
      </div>
    </div>
  );
}
