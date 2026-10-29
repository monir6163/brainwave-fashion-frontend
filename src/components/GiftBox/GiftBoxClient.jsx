"use client";

import getMedia from "@/utils/getMedia";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import Image from "next/image";
import { useState } from "react";

export default function GiftBoxCampaign() {
  const [formData, setFormData] = useState({
    name: "",
    review: "",
    socialLink: "",
    phoneNumber: "",
    screenshot: null,
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isBoxOpened, setIsBoxOpened] = useState(false);
  const [wonGift, setWonGift] = useState({});
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    // url pathaw
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData({ ...formData, screenshot: file });
    };
    if (file) {
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // ভ্যালিডেশন
    if (
      !formData.name ||
      !formData.review ||
      !formData.phoneNumber ||
      !formData.socialLink ||
      !formData.screenshot
    ) {
      alert("দয়া করে সব ফিল্ড পূরণ করুন!");
      return;
    }

    setUploading(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name);
      formDataToSend.append("review", formData.review);
      formDataToSend.append("phoneNumber", formData.phoneNumber);
      formDataToSend.append("socialLink", formData.socialLink);
      formDataToSend.append("screenshot", formData.screenshot);

      // validate phone number format

      const reviewLength = formData.review.trim().length;
      if (reviewLength < 20 || reviewLength > 500) {
        alert("দয়া করে ২০ থেকে ৫০০ অক্ষরের মধ্যে একটি রিভিউ লিখুন!");
        setUploading(false);
        return;
      }
      const phoneRegex = /^01[3-9]\d{8}$/;
      if (!phoneRegex.test(formData.phoneNumber)) {
        alert("দয়া করে সঠিক ফোন নম্বর দিন (যেমন: 017XXXXXXXX)!");
        setUploading(false);
        return;
      }

      // validate screenshot file type png/jpg/jpeg and size < 5MB
      const screenshotFile = formData.screenshot;
      if (
        !["image/png", "image/jpeg", "image/jpg"].includes(screenshotFile.type)
      ) {
        alert("দয়া করে PNG বা JPG ফরম্যাটের একটি ইমেজ ফাইল আপলোড করুন!");
        setUploading(false);
        return;
      }
      if (screenshotFile.size > 5 * 1024 * 1024) {
        alert("দয়া করে 5MB এর মধ্যে একটি ইমেজ ফাইল আপলোড করুন!");
        setUploading(false);
        return;
      }

      const fbpostRegex = /^https?:\/\/(www\.)?facebook\.com\/.+/;
      if (!fbpostRegex.test(formData.socialLink)) {
        alert("দয়া করে সঠিক Facebook পোস্ট লিংক দিন!");
        setUploading(false);
        return;
      }

      // আপনার API এন্ডপয়েন্টে পাঠান
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_URL}/api/v1/giftbox`,
        {
          method: "POST",
          body: formDataToSend,
        },
      );
      if (!response.ok) {
        throw new Error("সার্ভারে সমস্যা হয়েছে!");
      }

      // সিমুলেট করা API কল
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const data = await response.json();
      sessionStorage.setItem(
        "wonGift",
        JSON.stringify(data?.data?.randomProduct),
      );
      setWonGift(data?.data?.randomProduct);
      setIsSubmitted(true);
    } catch (error) {
      console.error("Error submitting form:", error);
      alert("সাবমিট করতে সমস্যা হয়েছে, আবার চেষ্টা করুন!");
    } finally {
      setUploading(false);
    }
  };

  const handleOpenBox = () => {
    if (isBoxOpened) return;
    setIsBoxOpened(true);
    confetti({
      particleCount: 150,
      spread: 90,
      origin: { y: 0.6 },
    });
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-gray-200 shadow-2xl p-8">
      {!isSubmitted && (
        <>
          <div className="mb-8 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-4 py-2 text-blue-700 font-semibold">
              🎁 Brainwave Fashion Gift Campaign
            </div>

            <h2 className="mt-4 text-2xl font-bold text-gray-900">
              মাত্র <span className="text-blue-600">৩টি সহজ কাজ</span> করেই জিতে
              নিন গিফট
            </h2>

            <p className="mt-2 text-gray-500">
              নিচের তথ্যগুলো পূরণ করুন। যাচাই শেষে বিজয়ীদের সাথে যোগাযোগ করা
              হবে।
            </p>
          </div>

          <div className="mb-6 rounded-2xl border border-blue-100 bg-gradient-to-r from-sky-50 to-indigo-50 p-5">
            <h3 className="font-bold text-blue-700 flex items-center gap-2">
              📢 অংশগ্রহণের নিয়ম
            </h3>

            <ul className="mt-3 space-y-2 text-sm text-gray-700">
              <li> Step 1: আমাদের ওয়েবসাইট থেকে কেনাকাটার অভিজ্ঞতা লিখুন।</li>

              <li>
                Step 2: আপনার Facebook আইডি থেকে কিংবা আমাদের ফেসবুক গ্রুপে
                Brainwave Fashion Mention করে আপনার রিভিউ ভিডিও আপলোড করুন!
                <span className="font-semibold text-blue-600">
                  হ্যাশ ট্যাগ হিসেবে #BrainwaveFashion
                </span>{" "}
                লিখুন এবং সেই পোস্টের লিংক সাবমিট করুন।
              </li>

              <li>
                Step 3: Facebook এ Brainwave Fashion এর পেজে গিয়ে রিভিউ দিন তার
                স্ক্রিনশট সাবমিট করুন।
              </li>

              <li className="font-semibold text-green-600">
                🎁 আপনি কি গিফট জিতলেন তা দেখতে "গিফট জিততে আবেদন করুন" বাটন
                ক্লিক করুন।
              </li>
            </ul>
          </div>
        </>
      )}

      {!isSubmitted ? (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* নাম ফিল্ড */}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              আপনার নাম <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="আপনার নাম"
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
            />
          </div>

          {/* রিভিউ ফিল্ড */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              কেনাকাটার অভিজ্ঞতা <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition"
              placeholder="Brainwave Fashion থেকে কেনাকাটার অভিজ্ঞতা লিখুন..."
              value={formData.review}
              onChange={(e) =>
                setFormData({ ...formData, review: e.target.value })
              }
            />
          </div>

          {/* ফোন নম্বর ফিল্ড */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ফোন নম্বর <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              required
              placeholder="০১৭XXXXXXXX"
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition"
              value={formData.phoneNumber}
              onChange={(e) =>
                setFormData({ ...formData, phoneNumber: e.target.value })
              }
            />
            <p className="text-xs text-gray-500 mt-1">
              🎁 বিজয়ী হলে এই নম্বরে যোগাযোগ করা হবে।
            </p>
          </div>

          {/* স্ক্রিনশট আপলোড ফিল্ড */}
          <div>
            <label className="block cursor-pointer">
              <div className="border-2 border-dashed border-blue-300 rounded-2xl bg-blue-50 hover:bg-blue-100 transition p-8 text-center">
                <div className="text-5xl">📷</div>

                <h4 className="font-semibold mt-3">
                  Fb Page Review Screenshot Upload
                </h4>

                <p className="text-sm text-gray-500 mt-1">PNG / JPG</p>

                <input
                  type="file"
                  hidden
                  accept="image/*"
                  onChange={handleFileChange}
                />
              </div>
            </label>
            {formData.screenshot && (
              <div className="mt-3 rounded-xl bg-green-50 p-3 text-green-700 font-medium">
                ✅ {formData.screenshot.name}
              </div>
            )}
          </div>

          {/* সোশ্যাল লিংক ফিল্ড */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Facebook পোস্ট লিংক <span className="text-red-500">*</span>
            </label>
            <input
              type="url"
              required
              placeholder="https://www.facebook.com/your-post-link"
              className="
rounded-xl
border
border-gray-300
bg-gray-50
px-4
py-3
focus:ring-4
focus:ring-blue-100 w-full
focus:border-blue-500
outline-none
transition
"
              value={formData.socialLink}
              onChange={(e) =>
                setFormData({ ...formData, socialLink: e.target.value })
              }
            />
            <p className="text-xs text-gray-500 mt-1">
              Facebook পোস্টের Public Link দিন।
            </p>
          </div>

          <button
            type="submit"
            disabled={uploading}
            className={`w-full
rounded-xl
bg-gradient-to-r
from-blue-600
to-violet-600
py-4
text-lg
font-bold
text-white
shadow-lg
transition
hover:-translate-y-1 cursor-pointer
hover:shadow-xl ${uploading ? "opacity-70 cursor-not-allowed" : ""}`}
          >
            {uploading ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                আপলোড হচ্ছে...
              </>
            ) : (
              "🎁 গিফট জিততে আবেদন করুন"
            )}
          </button>
        </form>
      ) : (
        // সাবমিট করার পর গিফট বক্স দেখাবে
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center py-8"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-4 py-2 text-blue-700 font-semibold mb-8">
            🎁 Brainwave Fashion Gift Campaign
          </div>
          {!isBoxOpened && (
            <>
              <h2 className="text-2xl font-bold mb-4 flex items-center justify-center gap-2">
                🎁 আপনার গিফট বক্স প্রস্তুত!
                <span className="text-3xl">🎉</span>
              </h2>
              <p className="text-gray-600 mb-8 border border-red-300 p-2 inline-block rounded">
                গিফট বক্সটিতে ক্লিক করে আপনার পুরস্কারটি দেখুন! 🎁
              </p>
            </>
          )}

          <div className="flex justify-center items-center mb-8">
            <motion.div
              onClick={handleOpenBox}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              animate={
                isBoxOpened
                  ? { rotate: [0, -15, 15, -15, 0], scale: 1.2 }
                  : { y: [0, -10, 0] }
              }
              transition={{ repeat: isBoxOpened ? 0 : Infinity, duration: 2 }}
              className="cursor-pointer text-8xl select-none"
            >
              {isBoxOpened ? "🎁" : "📦"}
            </motion.div>
          </div>

          {isBoxOpened && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 p-6 bg-gradient-to-r from-yellow-100 to-orange-100 rounded-xl border-2 border-yellow-400 shadow-inner"
            >
              <h3 className="text-xl font-bold text-yellow-800">
                {wonGift?.sname} আপনি জিতেছেন:
              </h3>
              <div>
                <Image
                  src={getMedia(wonGift?.image)}
                  alt={wonGift?.name || "Gift Image"}
                  width={150}
                  height={150}
                  className="mx-auto my-4 rounded-lg"
                />
                <p className="text-lg font-semibold text-yellow-900">
                  {wonGift?.name}
                </p>
                <p className="text-yellow-700 mt-2">
                  যার মূল্য: {wonGift?.price}
                </p>
                <a
                  href={`/product/${wonGift?._id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <button className="mt-4 px-6 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition cursor-pointer">
                    Product দেখুন
                  </button>
                </a>
              </div>
              <p className="text-sm text-gray-600 mt-3">
                আপনার ফোন নম্বরে পুরস্কার সম্পর্কিত তথ্য পাঠানো হবে
              </p>
            </motion.div>
          )}
        </motion.div>
      )}
    </div>
  );
}
