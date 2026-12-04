import Link from "next/link";
import { FestiveBg } from "@/components/FestiveBg";

export default function HomePage() {
  return (
    <FestiveBg>
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-5 py-10 safe-bottom">
        <p className="mb-2 text-center text-sm font-semibold uppercase tracking-[0.2em] text-[#C9A227]">
          Семейный праздник
        </p>
        <h1 className="font-display mb-3 text-center text-5xl leading-tight text-[#5C1A2E] sm:text-6xl">
          Юбилей
        </h1>
        <p className="mb-10 text-center text-base text-[#5C1A2E]/80">
          Командная викторина для всей семьи. Подключайтесь с телефона и
          соревнуйтесь за баллы!
        </p>

        <div className="flex flex-col gap-3">
          <Link
            href="/play"
            className="btn-press rounded-2xl bg-[#C6284A] px-6 py-4 text-center text-lg font-bold text-white shadow-lg shadow-rose-300/50 transition hover:brightness-105"
          >
            Играть
          </Link>
          <Link
            href="/screen"
            className="btn-press rounded-2xl border-2 border-[#C9A227]/60 bg-white/70 px-6 py-4 text-center text-lg font-bold text-[#5C1A2E] backdrop-blur transition hover:bg-white"
          >
            Экран зала
          </Link>
          <Link
            href="/host"
            className="btn-press rounded-2xl px-6 py-3 text-center text-sm font-semibold text-[#5C1A2E]/70 underline-offset-4 hover:underline"
          >
            Пульт ведущего
          </Link>
        </div>
      </main>
    </FestiveBg>
  );
}
