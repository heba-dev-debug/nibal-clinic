import MyAccount from "@/components/admin/MyAccount";

// Preview of "حسابي" (no account needed): saving only shows the messages.
export default function AccountPreview() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-3xl">حسابي</h1>
      <MyAccount name="الدكتورة نبال محاسنة" email="doctor@example.com" pendingEmail={null} justChanged={false} />
    </div>
  );
}
