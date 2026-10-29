import { useCallback, useEffect, useState } from "react";
const DEFAULT_OFFER = {
  eyebrow: "SEASONAL OFFER",
  title: "5% OFF MONSOON SALE",
  badge: "5% OFF",
  endDate: new Date(
    Date.now() + 21 * 24 * 60 * 60 * 1000 + 9 * 60 * 60 * 1000,
  ).toISOString(),
};

export default function CountdownOfferBanner({
  offer = DEFAULT_OFFER,
  onClose,
}) {
  const [dismissed, setDismissed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);
  const [pulse, setPulse] = useState(false);

  const calculateTimeLeft = useCallback((endDate) => {
    const diff = new Date(endDate).getTime() - Date.now();
    if (Number.isNaN(diff) || diff <= 0)
      return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    return {
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / (1000 * 60)) % 60),
      seconds: Math.floor((diff / 1000) % 60),
      expired: false,
    };
  }, []);

  useEffect(() => {
    setTimeLeft(calculateTimeLeft(offer.endDate));
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(offer.endDate));
      setPulse((p) => !p);
    }, 1000);
    return () => clearInterval(timer);
  }, [offer.endDate, calculateTimeLeft]);

  const handleClose = () => {
    setDismissed(true);
    onClose?.();
  };

  if (dismissed || !timeLeft || timeLeft.expired) return null;

  const pad = (n) => String(n).padStart(2, "0");
  const accent = "#fff";

  return (
    <div
      className="relative bg-cyan-700 w-full overflow-hidden text-white shadow-lg rounded-xl mb-3"
      role="region"
      aria-label="Seasonal offer countdown"
    >
      {/* thin gold hairline along the top edge — quiet signature detail */}
      <div className="h-[2px] w-full bg-white/30" />

      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-4">
        {/* Left: discount chip + offer text */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div
            className="hidden flex-shrink-0 flex-col items-center justify-center rounded-full border px-2 py-1.5 leading-none sm:flex"
            style={{ borderColor: `${accent}66`, minWidth: 56 }}
          >
            <span className="text-sm font-extrabold" style={{ color: accent }}>
              {offer.badge}
            </span>
          </div>
          <div className="min-w-0">
            <p
              className="text-[11px] font-semibold tracking-[0.2em] sm:text-xs"
              style={{ color: `${accent}cc` }}
            >
              {offer.eyebrow}
            </p>
            <p className="truncate text-base font-extrabold leading-tight tracking-tight sm:text-xl md:text-2xl">
              {offer.title}
            </p>
          </div>
        </div>

        {/* Right: split-flap countdown + close */}
        <div className="flex items-center justify-between gap-2 sm:justify-end sm:gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <FlapBlock
              value={pad(timeLeft.days)}
              label="DAYS"
              accent={accent}
            />
            <Colon accent={accent} />
            <FlapBlock
              value={pad(timeLeft.hours)}
              label="HRS"
              accent={accent}
            />
            <Colon accent={accent} />
            <FlapBlock
              value={pad(timeLeft.minutes)}
              label="MIN"
              accent={accent}
            />
            <Colon accent={accent} />
            <FlapBlock
              value={pad(timeLeft.seconds)}
              label="SEC"
              accent={accent}
              pulse={pulse}
              live
            />
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close offer banner"
            className="ml-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border transition hover:bg-white/10 sm:ml-2 sm:h-9 sm:w-9 cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white"
            style={{ borderColor: `${accent}55` }}
          >
            <CloseIcon />
          </button>
        </div>
      </div>
    </div>
  );
}

function FlapBlock({ value, label, accent, pulse, live }) {
  return (
    <div
      className="relative flex min-w-[46px] flex-col items-center overflow-hidden rounded-md bg-black/30 px-2 py-1 transition-transform duration-300 sm:min-w-[58px] sm:px-3 sm:py-1.5"
      style={{ transform: live && pulse ? "scale(1.05)" : "scale(1)" }}
    >
      {/* center seam — the split-flap reference */}
      <span
        className="pointer-events-none absolute left-0 top-1/2 h-px w-full -translate-y-1/2"
        style={{ background: `${accent}33` }}
      />
      <span className="text-lg font-extrabold leading-none tabular-nums sm:text-2xl">
        {value}
      </span>
      <span
        className="mt-0.5 text-[9px] font-semibold tracking-wide sm:text-[10px]"
        style={{ color: `${accent}aa` }}
      >
        {label}
      </span>
    </div>
  );
}

function Colon({ accent }) {
  return (
    <span
      className="text-lg font-bold sm:text-2xl"
      style={{ color: `${accent}99` }}
    >
      :
    </span>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 sm:h-5 sm:w-5">
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
