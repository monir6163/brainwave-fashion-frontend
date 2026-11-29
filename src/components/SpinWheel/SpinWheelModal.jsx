"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Modal, message } from "antd";
import { Check, Copy, Gift, Sparkles, Ticket, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useAutoLoginQuery,
  useGetSpinStatusQuery,
  usePlaySpinWheelMutation,
} from "@/redux/api/privateQuery";

const DEFAULT_PRIZES = [
  { id: 0, amount: 50, label: "৳50 ছাড়", color: "#0f766e" },
  { id: 1, amount: 150, label: "৳150 ছাড়", color: "#b91c1c" },
  { id: 2, amount: 75, label: "৳75 ছাড়", color: "#1d4ed8" },
  { id: 3, amount: 300, label: "৳300 ছাড়", color: "#7c3aed" },
  { id: 4, amount: 100, label: "৳100 ছাড়", color: "#047857" },
  { id: 5, amount: 500, label: "৳500 ছাড়", color: "#d97706" },
  { id: 6, amount: 120, label: "৳120 ছাড়", color: "#be123c" },
  { id: 7, amount: 200, label: "৳200 ছাড়", color: "#0369a1" },
];

const VISITOR_STORAGE_KEY = "bw_spin_visitor_id";
const SPIN_RESULT_STORAGE_KEY = "bw_spin_result_record";
const PENDING_COUPON_STORAGE_KEY = "bw_pending_spin_coupon";
const SESSION_POPUP_KEY = "bw_spin_popup_shown";

const getOrCreateVisitorId = () => {
  if (typeof window === "undefined") return "";
  let vid = localStorage.getItem(VISITOR_STORAGE_KEY);
  if (!vid) {
    vid = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(VISITOR_STORAGE_KEY, vid);
  }
  return vid;
};

const polarToCartesian = (cx, cy, r, angleDeg) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
};

const describeSlice = (cx, cy, r, startAngle, endAngle) => {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M",
    cx,
    cy,
    "L",
    start.x,
    start.y,
    "A",
    r,
    r,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
    "Z",
  ].join(" ");
};

const SpinWheelModal = () => {
  const router = useRouter();
  const [visitorId, setVisitorId] = useState("");
  const [open, setOpen] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wonRecord, setWonRecord] = useState(null);
  const [copied, setCopied] = useState(false);

  const { data: userInfo } = useAutoLoginQuery();
  const userEmail = userInfo?.data?.email || "";

  useEffect(() => {
    const vid = getOrCreateVisitorId();
    setVisitorId(vid);

    try {
      const cached = localStorage.getItem(SPIN_RESULT_STORAGE_KEY);
      if (cached) {
        setWonRecord(JSON.parse(cached));
      }
    } catch (_) {}
  }, []);

  const { data: statusData } = useGetSpinStatusQuery(
    { visitorId, userEmail },
    { skip: !visitorId },
  );

  const [playSpinWheel] = usePlaySpinWheelMutation();

  const prizes = useMemo(
    () =>
      Array.isArray(statusData?.prizes) && statusData.prizes.length
        ? statusData.prizes
        : DEFAULT_PRIZES,
    [statusData],
  );

  useEffect(() => {
    if (statusData?.hasSpun && statusData?.record) {
      setWonRecord(statusData.record);
      try {
        localStorage.setItem(
          SPIN_RESULT_STORAGE_KEY,
          JSON.stringify(statusData.record),
        );
      } catch (_) {}
    }
  }, [statusData]);

  // Auto-open once per browser session for users who haven't spun yet (only when enabled & autoPopup is on)
  useEffect(() => {
    if (!visitorId || !statusData) return;
    if (statusData.isEnabled === false || statusData.autoPopup === false) return;
    if (statusData?.hasSpun || wonRecord) return;
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(SESSION_POPUP_KEY)) return;

    const timer = setTimeout(() => {
      sessionStorage.setItem(SESSION_POPUP_KEY, "1");
      setOpen(true);
    }, 3500);

    return () => clearTimeout(timer);
  }, [visitorId, statusData, wonRecord]);

  const isEnabled = statusData ? statusData.isEnabled !== false : false;
  const maxPrizeAmount = useMemo(
    () => prizes.reduce((max, p) => Math.max(max, Number(p.amount) || 0), 0),
    [prizes],
  );
  const modalTitle = statusData?.title || "Lucky Spin & Win Discount!";
  const modalSubtitle =
    statusData?.subtitle ||
    "বোর্ডটি ঘোরান এবং জিতে নিন সরাসরি টাকার ডিসকাউন্ট কুপন";

  const sliceAngle = 360 / prizes.length;

  const handleSpin = async () => {
    if (isSpinning || wonRecord) return;
    setIsSpinning(true);

    try {
      const res = await playSpinWheel({ visitorId, userEmail }).unwrap();

      if (res?.alreadySpun && res?.record) {
        setWonRecord(res.record);
        localStorage.setItem(
          SPIN_RESULT_STORAGE_KEY,
          JSON.stringify(res.record),
        );
        localStorage.setItem(PENDING_COUPON_STORAGE_KEY, res.record.couponCode);
        setIsSpinning(false);
        message.info("আপনি ইতিমধ্যেই একবার স্পিন করেছেন!");
        return;
      }

      const targetIdx =
        typeof res?.prizeIndex === "number"
          ? res.prizeIndex
          : prizes.findIndex((p) => p.amount === res?.record?.prizeAmount);
      const safeIdx = targetIdx >= 0 ? targetIdx : 0;

      // Center of slice i is at (i * sliceAngle + sliceAngle / 2) degrees clockwise from 12 o'clock.
      // Rotating wheel clockwise by (360 - centerAngle) brings slice i to the top pointer.
      const centerAngle = safeIdx * sliceAngle + sliceAngle / 2;
      const jitter = (Math.random() - 0.5) * (sliceAngle * 0.45);
      const extraSpins = 360 * 7;
      const targetDeg = extraSpins + (360 - centerAngle) + jitter;

      setRotation(targetDeg);

      setTimeout(() => {
        setIsSpinning(false);
        if (res?.record) {
          setWonRecord(res.record);
          try {
            localStorage.setItem(
              SPIN_RESULT_STORAGE_KEY,
              JSON.stringify(res.record),
            );
            localStorage.setItem(
              PENDING_COUPON_STORAGE_KEY,
              res.record.couponCode,
            );
          } catch (_) {}
          message.success(
            `অভিনন্দন! আপনি ${res.record.prizeLabel} কুপন জিতেছেন!`,
          );
        }
      }, 4700);
    } catch (err) {
      setIsSpinning(false);
      message.error(
        err?.data?.message || "স্পিন করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।",
      );
    }
  };

  const handleCopyCode = () => {
    if (!wonRecord?.couponCode) return;
    navigator.clipboard?.writeText(wonRecord.couponCode);
    try {
      localStorage.setItem(PENDING_COUPON_STORAGE_KEY, wonRecord.couponCode);
    } catch (_) {}
    setCopied(true);
    message.success(`কুপন কোড কপি হয়েছে: ${wonRecord.couponCode}`);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApplyAtCheckout = () => {
    if (!wonRecord?.couponCode) return;
    try {
      localStorage.setItem(PENDING_COUPON_STORAGE_KEY, wonRecord.couponCode);
    } catch (_) {}
    setOpen(false);
    router.push("/checkout");
  };

  if (!isEnabled && !wonRecord) {
    return null;
  }

  return (
    <>
      {/* Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 md:bottom-6 left-4 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full shadow-2xl border-2 border-amber-300 bg-gradient-to-r from-[#881337] via-[#b91c1c] to-[#d97706] text-white font-semibold text-xs md:text-sm hover:scale-105 transition-transform cursor-pointer"
        aria-label="Spin and Win Discount"
      >
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-300 text-red-900 animate-spin [animation-duration:6s]">
          <Sparkles className="w-3.5 h-3.5" />
        </span>
        {wonRecord ? (
          <span>আপনার কুপন: ৳{wonRecord.prizeAmount}</span>
        ) : (
          <span>Spin & Win • ৳{maxPrizeAmount} পর্যন্ত ছাড়!</span>
        )}
      </button>

      <Modal
        open={open}
        onCancel={() => {
          if (!isSpinning) setOpen(false);
        }}
        footer={null}
        closeIcon={<X className="w-5 h-5 text-amber-200" />}
        centered
        width={480}
        styles={{
          content: {
            background:
              "radial-gradient(circle at top, #3b0764 0%, #1e1b4b 55%, #090d16 100%)",
            border: "2px solid #f59e0b",
            borderRadius: "20px",
            padding: "20px 18px",
          },
        }}
      >
        <div className="text-center text-white select-none">
          {/* Header */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-semibold mb-2">
            <Gift className="w-3.5 h-3.5" />
            <span>প্রতি ইউজারের জন্য ১ বার স্পিনের সুযোগ</span>
          </div>
          <h2 className="text-xl md:text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-200">
            {modalTitle}
          </h2>
          <p className="text-xs text-slate-300 mt-1 mb-4">{modalSubtitle}</p>

          {/* Casino Roulette Wheel Container */}
          <div className="relative mx-auto w-[280px] h-[280px] md:w-[310px] md:h-[310px] flex items-center justify-center">
            {/* Top Golden Pointer */}
            <div
              className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 drop-shadow-[0_4px_6px_rgba(0,0,0,0.8)]"
              style={{
                width: 0,
                height: 0,
                borderLeft: "14px solid transparent",
                borderRight: "14px solid transparent",
                borderTop: "26px solid #fbbf24",
              }}
            />

            {/* Outer Casino Rim with Lights */}
            <div className="relative w-full h-full rounded-full p-2.5 bg-gradient-to-b from-amber-300 via-yellow-500 to-amber-700 shadow-[0_0_35px_rgba(245,158,11,0.45)]">
              {/* Decorative Rim Bulbs */}
              {Array.from({ length: 16 }).map((_, idx) => {
                const angle = (idx * 360) / 16;
                const rad = (angle * Math.PI) / 180;
                const x = 50 + 47.5 * Math.cos(rad);
                const y = 50 + 47.5 * Math.sin(rad);
                return (
                  <span
                    key={idx}
                    className={`absolute w-2 h-2 rounded-full -translate-x-1/2 -translate-y-1/2 ${
                      idx % 2 === 0
                        ? "bg-white shadow-[0_0_6px_#fff]"
                        : "bg-amber-200"
                    }`}
                    style={{ left: `${x}%`, top: `${y}%` }}
                  />
                );
              })}

              {/* Rotating SVG Wheel */}
              <div
                className="w-full h-full rounded-full overflow-hidden border-4 border-amber-950 bg-slate-900"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: isSpinning
                    ? "transform 4.6s cubic-bezier(0.12, 0.85, 0.15, 1)"
                    : "none",
                }}
              >
                <svg viewBox="0 0 200 200" className="w-full h-full">
                  {prizes.map((prize, idx) => {
                    const startAngle = idx * sliceAngle;
                    const endAngle = startAngle + sliceAngle;
                    const midAngle = startAngle + sliceAngle / 2;
                    return (
                      <g key={prize.id}>
                        <path
                          d={describeSlice(100, 100, 100, startAngle, endAngle)}
                          fill={prize.color}
                          stroke="#fbbf24"
                          strokeWidth="1.2"
                        />
                        <g
                          transform={`translate(100, 100) rotate(${midAngle})`}
                        >
                          <text
                            x="0"
                            y="-64"
                            fill="#ffffff"
                            fontSize="10.5"
                            fontWeight="800"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            style={{
                              textShadow: "0 1px 2px rgba(0,0,0,0.9)",
                            }}
                          >
                            ৳{prize.amount}
                          </text>
                          <text
                            x="0"
                            y="-50"
                            fill="#fef3c7"
                            fontSize="6.5"
                            fontWeight="600"
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            ছাড়
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Center Spin Button */}
              <button
                type="button"
                onClick={handleSpin}
                disabled={isSpinning || !!wonRecord}
                className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-16 h-16 rounded-full border-4 border-amber-200 font-extrabold text-xs tracking-wider shadow-xl flex items-center justify-center transition-transform ${
                  wonRecord
                    ? "bg-slate-700 text-slate-300 cursor-not-allowed"
                    : isSpinning
                      ? "bg-amber-600 text-white cursor-wait scale-95"
                      : "bg-gradient-to-b from-amber-400 to-red-600 text-white hover:scale-105 cursor-pointer"
                }`}
              >
                {isSpinning ? "..." : wonRecord ? "DONE" : "SPIN"}
              </button>
            </div>
          </div>

          {/* Action / Result Area */}
          <div className="mt-5">
            {!wonRecord ? (
              <button
                type="button"
                onClick={handleSpin}
                disabled={isSpinning}
                className="w-full py-3 rounded-xl font-bold text-sm md:text-base bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-slate-950 shadow-lg hover:brightness-105 active:scale-[0.99] transition cursor-pointer disabled:opacity-60"
              >
                {isSpinning ? "বোর্ড ঘুরছে..." : "🎰 এখনই স্পিন করুন!"}
              </button>
            ) : (
              <div className="rounded-xl bg-white/10 border border-amber-400/50 p-4 text-center space-y-3">
                <div className="flex items-center justify-center gap-2 text-amber-300 font-bold text-base">
                  <Ticket className="w-5 h-5" />
                  <span>
                    অভিনন্দন! আপনি পেয়েছেন ৳{wonRecord.prizeAmount} ডিসকাউন্ট!
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 bg-slate-950/70 border border-dashed border-amber-400 rounded-lg px-3 py-2">
                  <span className="font-mono font-bold text-amber-200 text-base tracking-wider">
                    {wonRecord.couponCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleApplyAtCheckout}
                  className="w-full py-2.5 rounded-lg bg-[#086972] hover:bg-[#06545b] text-white font-semibold text-sm transition cursor-pointer"
                >
                  Checkout-এ গিয়ে ৳{wonRecord.prizeAmount} ছাড় নিন →
                </button>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
};

export default SpinWheelModal;
