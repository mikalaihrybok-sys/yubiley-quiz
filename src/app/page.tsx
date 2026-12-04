import Link from "next/link";
import { FestiveBg } from "@/components/FestiveBg";

export default function HomePage() {
  return (
    <FestiveBg>
      <main className="safe-top mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-8 safe-bottom">
        <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
          Семейный праздник
        </p>
        <h1 className="font-display mb-3 text-center text-[2.75rem] leading-[1.05] text-ink sm:text-5xl">
          Юбилей Сашеньки
        </h1>
        <p className="mb-8 text-center text-[15px] leading-relaxed text-ink-soft">
          Командная викторина. Заходите с телефона и играйте вместе.
        </p>

        <div className="flex flex-col gap-3">
          <Link
            href="/play"
            className="btn-press touch-btn bg-accent px-6 py-4 text-center text-lg text-white shadow-md shadow-[#3F6F64]/25 transition hover:bg-accent-deep"
          >
            Играть
          </Link>
          <Link
            href="/screen"
            className="btn-press touch-btn border border-ink/15 bg-white/70 px-6 py-4 text-center text-lg text-ink backdrop-blur transition hover:bg-white"
          >
            Экран зала
          </Link>
          <Link
            href="/host"
            className="btn-press rounded-2xl px-6 py-3 text-center text-sm font-semibold text-ink-soft underline-offset-4 hover:underline"
          >
            Пульт ведущего
          </Link>
        </div>
      </main>
    </FestiveBg>
  );
}
