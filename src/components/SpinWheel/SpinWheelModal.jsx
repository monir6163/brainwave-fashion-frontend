"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Modal, message } from "antd";
import { Check, Copy, Gift, Sparkles, Tag, Ticket, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useAutoLoginQuery,
  useGetSpinStatusQuery,
  usePlaySpinWheelMutation,
} from "@/redux/api/privateQuery";

const DEFAULT_PRIZES = [
  { id: 0, amount: 50, label: "৳50 ছাড়" },
  { id: 1, amount: 150, label: "৳150 ছাড়" },
  { id: 2, amount: 75, label: "৳75 ছাড়" },
  { id: 3, amount: 300, label: "৳300 ছাড়" },
  { id: 4, amount: 100, label: "৳100 ছাড়" },
  { id: 5, amount: 500, label: "৳500 ছাড়" },
];

const VISITOR_STORAGE_KEY = "bw_spin_visitor_id";
const SPIN_RESULT_STORAGE_KEY = "bw_spin_result_record";
const PENDING_COUPON_STORAGE_KEY = "bw_pending_spin_coupon";

const getOrCreateVisitorId = () => {
  if (typeof window === "undefined") return "";
  let vid = localStorage.getItem(VISITOR_STORAGE_KEY);
  if (!vid) {
    vid = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(VISITOR_STORAGE_KEY, vid);
  }
  return vid;
};

const SpinWheelModal = () => {
  const router = useRouter();
  const [visitorId, setVisitorId] = useState("");
  const [open, setOpen] = useState(false);
  const [selectedBox, setSelectedBox] = useState(null);
  const [isOpening, setIsOpening] = useState(false);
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

  const [claimDiscountVoucher] = usePlaySpinWheelMutation();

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

  const isEnabled = statusData ? statusData.isEnabled !== false : false;
  const maxPrizeAmount = useMemo(
    () => prizes.reduce((max, p) => Math.max(max, Number(p.amount) || 0), 0),
    [prizes],
  );

  const handleOpenGiftBox = async (boxIndex) => {
    if (isOpening || wonRecord) return;
    setSelectedBox(boxIndex);
    setIsOpening(true);

    try {
      const res = await claimDiscountVoucher({ visitorId, userEmail }).unwrap();

      if (res?.alreadySpun && res?.record) {
        setWonRecord(res.record);
        localStorage.setItem(
          SPIN_RESULT_STORAGE_KEY,
          JSON.stringify(res.record),
        );
        localStorage.setItem(PENDING_COUPON_STORAGE_KEY, res.record.couponCode);
        setIsOpening(false);
        message.info("আপনি ইতিমধ্যেই আপনার গিফট ভাউচার সংগ্রহ করেছেন!");
        return;
      }

      setTimeout(() => {
        setIsOpening(false);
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
            `অভিনন্দন! আপনি ${res.record.prizeLabel} ভাউচার পেয়েছেন!`,
          );
        }
      }, 900);
    } catch (err) {
      setIsOpening(false);
      setSelectedBox(null);
      message.error(
        err?.data?.message || "ভাউচার সংগ্রহ করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।",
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
    message.success(`ভাউচার কোড কপি হয়েছে: ${wonRecord.couponCode}`);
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
      {/* Clean E-commerce Floating Voucher Button (Meta Ads Safe) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 md:bottom-6 left-4 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full shadow-lg border border-teal-200 bg-[#086972] hover:bg-[#06545b] text-white font-semibold text-xs md:text-sm transition-transform hover:scale-105 cursor-pointer"
        aria-label="Claim Welcome Discount Voucher"
      >
        <Gift className="w-4 h-4 text-amber-300" />
        {wonRecord ? (
          <span>আপনার ভাউচার: ৳{wonRecord.prizeAmount} ছাড়</span>
        ) : (
          <span>গিফট ভাউচার • ৳{maxPrizeAmount} পর্যন্ত ছাড়</span>
        )}
      </button>

      <Modal
        open={open}
        onCancel={() => {
          if (!isOpening) setOpen(false);
        }}
        footer={null}
        closeIcon={<X className="w-5 h-5 text-gray-500" />}
        centered
        width={460}
        styles={{
          content: {
            background: "#ffffff",
            borderRadius: "16px",
            padding: "24px 20px",
          },
        }}
      >
        <div className="text-center select-none">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-[#086972] text-xs font-semibold mb-2">
            <Tag className="w-3.5 h-3.5" />
            <span>কাস্টমার ওয়েলকাম অফার (১ বারের জন্য)</span>
          </div>

          <h2 className="text-xl font-bold text-gray-900">
            আপনার জন্য স্পেশাল ডিসকাউন্ট ভাউচার!
          </h2>
          <p className="text-xs text-gray-500 mt-1 mb-5">
            {wonRecord
              ? "অর্ডার করার সময় নিচের কুপন কোডটি ব্যবহার করে ছাড় নিন"
              : "যেকোনো একটি গিফট বক্সে ক্লিক করে আপনার ডিসকাউন্ট কোডটি আনলক করুন"}
          </p>

          {!wonRecord ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                {[0, 1, 2].map((boxIdx) => {
                  const active = selectedBox === boxIdx && isOpening;
                  return (
                    <button
                      key={boxIdx}
                      type="button"
                      disabled={isOpening}
                      onClick={() => handleOpenGiftBox(boxIdx)}
                      className={`group flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all cursor-pointer ${
                        active
                          ? "border-[#086972] bg-teal-50 scale-95 animate-pulse"
                          : "border-gray-200 bg-gradient-to-b from-teal-50/60 to-white hover:border-[#086972] hover:shadow-md"
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-[#086972]/10 text-[#086972] flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                        <Gift className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-bold text-gray-800">
                        {active ? "খুলছে..." : `গিফট #${boxIdx + 1}`}
                      </span>
                      <span className="text-[10px] text-[#086972] mt-0.5 font-medium">
                        ক্লিক করুন
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
                <Sparkles className="w-3.5 h-3.5 text-[#086972]" />
                <span>প্রতিটি গিফট বক্সে ৳50 থেকে ৳{maxPrizeAmount} পর্যন্ত নিশ্চিত ছাড়!</span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-4 text-center space-y-3">
              <div className="flex items-center justify-center gap-2 text-[#086972] font-bold text-base">
                <Ticket className="w-5 h-5" />
                <span>
                  অভিনন্দন! আপনি পেয়েছেন ৳{wonRecord.prizeAmount} ডিসকাউন্ট!
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 bg-white border border-dashed border-[#086972] rounded-lg px-3 py-2">
                <span className="font-mono font-bold text-gray-900 text-base tracking-wider">
                  {wonRecord.couponCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#086972] text-white text-xs font-semibold hover:bg-[#06545b] cursor-pointer"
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
      </Modal>
    </>
  );
};

export default SpinWheelModal;
