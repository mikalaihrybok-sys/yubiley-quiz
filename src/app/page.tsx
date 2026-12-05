import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { FestiveBg } from "@/components/FestiveBg";

export default function HomePage() {
  return (
    <FestiveBg>
      <main className="safe-top mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-8 safe-bottom">
        <div className="mb-4 flex justify-center">
          <span className="festive-ribbon">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C4A574]" />
            Сегодня особенный день
            <span className="h-1.5 w-1.5 rounded-full bg-[#C47A8A]" />
          </span>
        </div>

        <div className="glass-strong ios-card festive-frame shine celebrate-pulse mb-7 px-5 py-8">
          <BrandMark size="lg" />
          <p className="vibrancy mt-4 text-center text-[15px] leading-relaxed">
            Командная викторина. Заходите с телефона и играйте вместе.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            href="/play"
            className="btn-press btn-primary touch-btn px-6 py-4 text-center text-lg"
          >
            Играть
          </Link>
          <Link
            href="/screen"
            className="btn-press btn-secondary touch-btn px-6 py-4 text-center text-lg"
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
