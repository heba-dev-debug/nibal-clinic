"use client";

// The owner deletes a patient completely, from the bottom of their file. Two steps, so it never happens by a slip.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "../Button";
import { deletePatient } from "@/lib/actions/admin/patients";

export default function DeletePatientButton({ id, name, backHref }: { id: string; name: string; backHref: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setPending(true);
    setError("");
    const result = await deletePatient(id);
    setPending(false);
    if (result.ok) router.push(backHref);
    else setError(result.error.message);
  }

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="inline-flex items-center gap-2 text-sm text-destructive hover:underline">
        <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
        حذف المريض
      </button>
    );
  }
  return (
    <div role="alertdialog" aria-label="حذف المريض" className="rounded-card border border-destructive/40 bg-destructive/5 p-5">
      <p className="text-sm">
        متأكدة؟ رح ينحذف ملف <span className="font-medium">{name}</span> كامل: المواعيد، والزيارات، والإجراءات، والدفعات. ما في رجعة.
      </p>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      <div className="mt-4 flex items-center gap-3">
        <Button pending={pending} onClick={remove} className="bg-destructive text-white hover:bg-destructive/90">احذف نهائيًا</Button>
        <button type="button" onClick={() => setAsking(false)} className="text-sm text-primary">تراجع</button>
      </div>
    </div>
  );
}
