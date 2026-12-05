interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  subtitle?: string;
  centered?: boolean;
}

export function BrandMark({
  size = "md",
  subtitle = "Семейный праздник",
  centered = true,
}: BrandMarkProps) {
  const titleClass =
    size === "lg"
      ? "text-[2.75rem] sm:text-5xl"
      : size === "sm"
        ? "text-[1.85rem] sm:text-3xl"
        : "text-[2.2rem] sm:text-4xl";

  return (
    <div className={centered ? "text-center" : "text-left"}>
      <div
        className={`mb-2 flex items-center gap-2 ${
          centered ? "justify-center" : "justify-start"
        }`}
      >
        <span className="ornament-line" />
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#E8C98A] to-[#C4A574] shadow-sm">
          <span className="h-2 w-2 rotate-45 rounded-[2px] bg-white/90" />
        </span>
        <span className="ornament-line" />
      </div>
      <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
        {subtitle}
      </p>
      <h1 className={`font-display leading-[1.05] text-ink ${titleClass}`}>
        Юбилей Сашеньки
      </h1>
      <div
        className={`mt-3 flex items-center gap-2 ${
          centered ? "justify-center" : "justify-start"
        }`}
      >
        <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#C4A574]/70" />
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C47A8A]/80">
          викторина
        </span>
        <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#C4A574]/70" />
      </div>
    </div>
  );
}
