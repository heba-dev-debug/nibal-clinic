// D-17: "ابتداءً من 150 ₪", or "السعر بعد الكشف" when the price is hidden or unknown.
export default function Price({ priceFrom, showPrice, className = "" }: { priceFrom: number | null; showPrice: boolean; className?: string }) {
  if (!showPrice || priceFrom === null) {
    return <span className={className}>السعر بعد الكشف</span>;
  }
  return (
    <span className={className}>
      ابتداءً من <span dir="ltr">{priceFrom} ₪</span>
    </span>
  );
}
