export function FestiveBg({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-0 festive-bg" />
      <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-[#C9A227]/25 blur-3xl sparkle" />
      <div className="pointer-events-none absolute -bottom-28 -right-16 h-80 w-80 rounded-full bg-[#C6284A]/20 blur-3xl sparkle-delayed" />
      <div className="pointer-events-none absolute left-1/3 top-1/2 h-56 w-56 -translate-y-1/2 rounded-full bg-[#1E6BB8]/15 blur-3xl" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
