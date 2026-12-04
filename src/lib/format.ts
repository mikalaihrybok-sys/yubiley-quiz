export function formatCorrect(value: string | number | boolean | undefined): string {
  if (value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Верно" : "Неверно";
  return String(value);
}
