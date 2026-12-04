export function FestiveBg({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-0 festive-bg" />
      <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-[#7FA894]/25 blur-3xl sparkle sm:h-72 sm:w-72" />
      <div className="pointer-events-none absolute -bottom-24 -right-12 h-64 w-64 rounded-full bg-[#B89A4E]/18 blur-3xl sparkle-delayed sm:h-80 sm:w-80" />
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-44 w-44 -translate-x-1/2 rounded-full bg-[#A8C4BC]/20 blur-3xl" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
