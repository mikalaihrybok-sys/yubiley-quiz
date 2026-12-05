const CONFETTI = [
  { left: "8%", top: "18%", delay: "0s", color: "#C47A8A", size: 8, rot: 18 },
  { left: "18%", top: "72%", delay: "1.1s", color: "#C4A574", size: 7, rot: -22 },
  { left: "28%", top: "12%", delay: "2.2s", color: "#E8B7C4", size: 6, rot: 40 },
  { left: "42%", top: "80%", delay: "0.6s", color: "#D4B56A", size: 9, rot: 12 },
  { left: "58%", top: "16%", delay: "1.8s", color: "#C47A8A", size: 7, rot: -30 },
  { left: "72%", top: "68%", delay: "0.3s", color: "#E2CFA0", size: 8, rot: 25 },
  { left: "84%", top: "24%", delay: "2.6s", color: "#C4A574", size: 6, rot: -14 },
  { left: "90%", top: "58%", delay: "1.4s", color: "#E8B7C4", size: 7, rot: 35 },
];

export function FestiveBg({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-0 festive-bg" />

      <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-[#E8B7C4]/40 blur-3xl sparkle sm:h-80 sm:w-80" />
      <div className="pointer-events-none absolute -bottom-28 -right-16 h-72 w-72 rounded-full bg-[#E2CFA0]/35 blur-3xl sparkle-delayed sm:h-96 sm:w-96" />
      <div className="pointer-events-none absolute left-[40%] top-[45%] h-52 w-52 -translate-x-1/2 rounded-full bg-[#D9C0CE]/28 blur-3xl" />

      {/* Soft festive confetti (shapes only) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {CONFETTI.map((c, i) => (
          <span
            key={i}
            className="confetti-piece absolute opacity-70"
            style={{
              left: c.left,
              top: c.top,
              width: c.size,
              height: c.size * (i % 2 === 0 ? 1.5 : 1),
              background: c.color,
              borderRadius: i % 3 === 0 ? "999px" : "3px",
              transform: `rotate(${c.rot}deg)`,
              animationDelay: c.delay,
            }}
          />
        ))}
      </div>

      {/* Soft bokeh sparkles */}
      <div className="pointer-events-none absolute inset-0">
        <span className="bokeh absolute left-[12%] top-[30%]" />
        <span className="bokeh absolute left-[70%] top-[22%] bokeh-delay" />
        <span className="bokeh absolute left-[55%] top-[75%] bokeh-delay-2" />
        <span className="bokeh absolute left-[25%] top-[58%]" />
      </div>

      <div className="relative z-10">{children}</div>
    </div>
  );
}
