// Numeric dates read left to right inside Arabic text: "7/11/2026", not "2026/11/7" (the doctor's choice: the month
// as a number, since not everyone knows the month names). Wraps every d/m/y (and m/y) in an invisible LTR isolate.
export function ltrDate(s: string): string {
  return s
    .replace(/(\d{1,2})‏?\/(\d{1,2})‏?\/(\d{4})/g, "⁦$1/$2/$3⁩")
    .replace(/(?<![\d/‏])(\d{1,2})‏?\/(\d{4})/g, "⁦$1/$2⁩");
}
