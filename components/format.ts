// Display helpers shared by components (D-18: everything in Asia/Hebron).

const DAY_NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

/** [6, 1, 3] → "السبت، الاثنين، الأربعاء" (the week starts on Saturday here). */
export function formatDays(days: number[]): string {
  return [...days]
    .sort((a, b) => ((a + 1) % 7) - ((b + 1) % 7))
    .map((d) => DAY_NAMES[d])
    .join("، ");
}
