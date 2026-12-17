/* Фирменный дым moto-selection.ru — прозрачный PNG 1680×625 (2.69:1),
   края гаснут альфой (верх ~0.2%, левые/правые кромки 0%), банк дыма
   плотнее всего на 60–90% высоты кадра. Поэтому НИКОГДА не тянуть его
   через object-cover в фиксированную полосу: срез банки посередине
   выглядит как обрубленная рамка (было: h-64 object-bottom в #partners).
   Правильный способ — натуральная пропорция w-full h-auto с нижней
   привязкой: на 1440px это ~536px дымки, на мобильных ~140px, кропа нет
   вовсе. opacity подбирается по секции (пик альфы PNG ~0.37). */
const FOG_SRC = "https://static.tildacdn.com/tild6131-6233-4862-b732-323433396136/1-20220209_004453.png";

export function FogBand({
  className = "",
  opacity = 0.5,
  flip = false,
  maxH,
  blend,
}: {
  className?: string;
  opacity?: number;
  flip?: boolean;
  /** Ограничить высоту полосы (px): банк дыма прижимается к низу, срез
      сверху гасится маской, чтобы не было видно «обрубка». */
  maxH?: number;
  /** mix-blend-mode слоя. Для светлых/цветных фонов (золотая витрина
      партнёров) — "screen": дым светит, а не грязнит. */
  blend?: "screen" | "soft-light";
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-x-0 bottom-0 flex items-end justify-center overflow-hidden ${className}`}
      style={{ opacity, maxHeight: maxH, mixBlendMode: blend }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={FOG_SRC}
        alt=""
        loading="lazy"
        className="h-auto w-full shrink-0"
        style={{
          transform: flip ? "scaleX(-1)" : undefined,
          maskImage: maxH ? "linear-gradient(to top, black 62%, transparent 96%)" : undefined,
          WebkitMaskImage: maxH ? "linear-gradient(to top, black 62%, transparent 96%)" : undefined,
        }}
      />
    </div>
  );
}
