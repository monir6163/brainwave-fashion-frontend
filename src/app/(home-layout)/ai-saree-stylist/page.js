"use client";

import AiJewelryTryOnModal from "@/components/AiTryOn/AiJewelryTryOnModal";
import { useMatchSareeJewelryMutation } from "@/redux/api/privateQuery";
import { useAppDispatch } from "@/redux/hooks";
import { changeShowCartSideBar } from "@/redux/slice/cartSideBarSlice";
import { addToCart } from "@/utils/cart";
import getMedia from "@/utils/getMedia";
import { isProductOutOfStock } from "@/utils/stock";
import { message } from "antd";
import {
  CheckCircle2,
  Palette,
  Sparkles,
  Upload,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BsCartPlusFill } from "react-icons/bs";
import { IoBagSharp } from "react-icons/io5";

/**
 * Client-side K-Means / Histogram Dominant Color Palette Extractor
 * Extracts the top 5 dominant colors (body + border/zari accents) from
 * the uploaded saree image in the browser canvas.
 */
const extractSareePalette = (imgEl) => {
  const canvas = document.createElement("canvas");
  const size = 96;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(imgEl, 0, 0, size, size);

  const data = ctx.getImageData(0, 0, size, size).data;
  const buckets = new Map();

  // Sample central 80% of the image so background corners don't skew the saree color
  const margin = Math.floor(size * 0.1);
  for (let y = margin; y < size - margin; y += 2) {
    for (let x = margin; x < size - margin; x += 2) {
      const idx = (y * size + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];
      if (a < 128) continue;

      // Quantize RGB into 24-step bins
      const qr = Math.min(255, Math.round(r / 24) * 24);
      const qg = Math.min(255, Math.round(g / 24) * 24);
      const qb = Math.min(255, Math.round(b / 24) * 24);
      const key = `${qr},${qg},${qb}`;

      const prev = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
      prev.count += 1;
      prev.r += r;
      prev.g += g;
      prev.b += b;
      buckets.set(key, prev);
    }
  }

  const sorted = [...buckets.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  // Deduplicate very close colors so we capture both primary saree color and border/zari color
  const distinctHex = [];
  for (const item of sorted) {
    const avgR = Math.round(item.r / item.count);
    const avgG = Math.round(item.g / item.count);
    const avgB = Math.round(item.b / item.count);

    const tooClose = distinctHex.some((existing) => {
      const dist = Math.sqrt(
        (avgR - existing.r) ** 2 +
          (avgG - existing.g) ** 2 +
          (avgB - existing.b) ** 2,
      );
      return dist < 42;
    });

    if (!tooClose) {
      const hex =
        "#" +
        [avgR, avgG, avgB]
          .map((v) => v.toString(16).padStart(2, "0"))
          .join("");
      distinctHex.push({ r: avgR, g: avgG, b: avgB, hex });
    }
    if (distinctHex.length >= 5) break;
  }

  return distinctHex.map((d) => d.hex);
};

const OCCASIONS = [
  { key: "wedding", label: "বিয়ে / ব্রাইডাল (Wedding / Bridal)" },
  { key: "party", label: "উৎসব / পার্টি (Festive / Party)" },
  { key: "casual", label: "ক্যাজুয়াল / অফিস (Casual / Elegant)" },
];

const AiSareeStylistPage = () => {
  const [sareePreview, setSareePreview] = useState(null);
  const [sareeFile, setSareeFile] = useState(null);
  const [palette, setPalette] = useState([]);
  const [occasion, setOccasion] = useState("wedding");
  const [tryOnProduct, setTryOnProduct] = useState(null);

  const [matchSareeJewelry, { data: result, isLoading }] =
    useMatchSareeJewelryMutation();
  const dispatch = useAppDispatch();
  const router = useRouter();

  const runAnalysis = async (extractedPalette, file, selectedOccasion) => {
    try {
      const formData = new FormData();
      formData.append("palette", JSON.stringify(extractedPalette));
      formData.append("occasion", selectedOccasion);
      if (file) {
        formData.append("file", file);
      }
      await matchSareeJewelry(formData).unwrap();
    } catch {
      message.error("শাড়ি বিশ্লেষণ করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।");
    }
  };

  const handleSareeUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      message.error("অনুগ্রহ করে শাড়ির একটি সঠিক ছবি সিলেক্ট করুন");
      return;
    }
    setSareeFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setSareePreview(dataUrl);
      const img = new window.Image();
      img.onload = () => {
        const colors = extractSareePalette(img);
        setPalette(colors);
        runAnalysis(colors, file, occasion);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleQuickCart = (product, action = "cart") => {
    if (isProductOutOfStock(product)) {
      return message.error("এই প্রোডাক্টটি স্টক আউট");
    }
    const finalPrice = (product?.price || 0) - (product?.discount || 0);
    addToCart(dispatch, {
      product: product?._id,
      name: product?.title,
      price: finalPrice,
      image: product?.media?.name || product?.allMedia?.[0]?.name || "",
      quantity: 1,
      color: "",
      material: "",
      height: "",
      size: "",
      variant: "",
      width: "",
    });
    if (action === "buy") {
      router.push("/checkout");
    } else {
      dispatch(changeShowCartSideBar(true));
      message.success("কার্টে যোগ করা হয়েছে!");
    }
  };

  const analysis = result?.analysis;
  const matchedProducts = result?.products || [];

  return (
    <div className="max-w-6xl mx-auto py-4 px-2 md:px-4 space-y-6">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-cyan-800 via-teal-700 to-amber-700 rounded-2xl p-5 md:p-8 text-white shadow-lg">
        <div className="max-w-2xl space-y-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            AI Saree-to-Jewelry Stylist
          </span>
          <h1 className="text-xl md:text-3xl font-extrabold leading-snug">
            আপনার শাড়ির ছবি দিন, AI খুঁজে দেবে সবচেয়ে মানানসই জুয়েলারি!
          </h1>
          <p className="text-xs md:text-sm text-cyan-100 leading-relaxed">
            আপনার শাড়ির রঙ, পাড়ের জরির কাজ ও ডিজাইন বিশ্লেষণ করে আমাদের কালেকশন
            থেকে কোন জুয়েলারি সেটটি আপনার শাড়ির সাথে সবচেয়ে পারফেক্ট মানাবে তা
            AI সাজেশন দেবে—এবং সাথে সাথেই নিজের ছবিতে পরেও (Try-On) দেখতে পারবেন!
          </p>
        </div>
      </div>

      {/* Upload + Analysis Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Saree Upload Card */}
        <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl p-4 md:p-5 shadow-sm space-y-4">
          <h2 className="font-bold text-gray-800 text-base flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-cyan-700" />
            ১. আপনার শাড়ির ছবি আপলোড করুন
          </h2>

          <div>
            <p className="text-xs font-semibold text-gray-500 mb-1.5">
              কোন অনুষ্ঠানের জন্য পরবেন?
            </p>
            <div className="flex flex-wrap gap-2">
              {OCCASIONS.map((occ) => (
                <button
                  key={occ.key}
                  type="button"
                  onClick={() => {
                    setOccasion(occ.key);
                    if (palette.length > 0) {
                      runAnalysis(palette, sareeFile, occ.key);
                    }
                  }}
                  className={`text-xs px-3 py-1.5 rounded-full border font-medium transition cursor-pointer ${
                    occasion === occ.key
                      ? "bg-cyan-700 text-white border-cyan-700"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:border-cyan-700"
                  }`}
                >
                  {occ.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block border-2 border-dashed border-cyan-600/40 hover:border-cyan-700 bg-cyan-50/30 rounded-2xl p-4 text-center cursor-pointer transition">
            {sareePreview ? (
              <div className="space-y-3">
                <div className="relative w-full h-60 rounded-xl overflow-hidden bg-gray-100 border">
                  <img
                    src={sareePreview}
                    alt="Uploaded Saree"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 bg-white px-3 py-1.5 rounded-lg border border-cyan-200 shadow-xs">
                  <Upload className="w-3.5 h-3.5" />
                  অন্য শাড়ির ছবি পরিবর্তন করুন
                </span>
              </div>
            ) : (
              <div className="py-10 space-y-3">
                <div className="w-12 h-12 rounded-full bg-cyan-100 text-cyan-700 flex items-center justify-center mx-auto">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800 text-sm">
                    শাড়ির ছবি সিলেক্ট করতে এখানে ক্লিক করুন
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    JPG, PNG বা মোবাইল ক্যামেরায় তোলা শাড়ির ছবি
                  </p>
                </div>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleSareeUpload}
              className="hidden"
            />
          </label>

          {/* Extracted Saree Color Palette */}
          {palette.length > 0 && (
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
              <p className="text-xs font-semibold text-gray-600 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-cyan-700" />
                AI শনাক্তকৃত শাড়ি ও পাড়ের রঙ (Click any color to prioritize):
              </p>
              <div className="flex items-center gap-2.5">
                {palette.map((hex, i) => (
                  <button
                    key={hex + i}
                    type="button"
                    onClick={() => {
                      const reordered = [
                        hex,
                        ...palette.filter((c) => c !== hex),
                      ];
                      setPalette(reordered);
                      runAnalysis(reordered, sareeFile, occasion);
                    }}
                    title={`Color ${hex} — click to match primarily with this shade`}
                    className={`h-8 w-8 rounded-full border-2 transition-transform cursor-pointer ${
                      i === 0
                        ? "ring-2 ring-offset-2 ring-cyan-700 scale-110 border-white"
                        : "border-white hover:scale-105"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: AI Stylist Recommendation & Matched Jewelry Grid */}
        <div className="lg:col-span-7 space-y-4">
          {isLoading && (
            <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-cyan-700 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="font-semibold text-gray-700 text-sm">
                AI আপনার শাড়ির রঙ ও পাড়ের কাজের সাথে সেরা জুয়েলারি খুঁজছে...
              </p>
            </div>
          )}

          {!isLoading && !analysis && (
            <div className="bg-white border border-gray-200 rounded-2xl p-8 md:p-12 text-center space-y-3 text-gray-500">
              <Sparkles className="w-10 h-10 text-amber-500 mx-auto" />
              <h3 className="text-base md:text-lg font-bold text-gray-800">
                বাম পাশ থেকে আপনার শাড়ির ছবি আপলোড করুন
              </h3>
              <p className="text-xs md:text-sm max-w-md mx-auto">
                ছবি আপলোড করার সাথে সাথেই AI আপনার শাড়ির সাথে কোন কালার ও
                ডিজাইনের জুয়েলারি সবচেয়ে ভালো মানাবে তা এখানে দেখিয়ে দেবে।
              </p>
            </div>
          )}

          {!isLoading && analysis && (
            <>
              {/* AI Stylist Verdict Card */}
              <div className="bg-gradient-to-br from-amber-50 via-white to-cyan-50 border border-amber-200/80 rounded-2xl p-4 md:p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Stylist Recommendation
                  </span>
                  <span className="text-xs font-semibold text-cyan-800 bg-cyan-100/80 px-2.5 py-1 rounded-md">
                    শনাক্তকৃত রঙ: {analysis.colorNameBn} • {analysis.zariTone}
                  </span>
                </div>

                <p className="text-sm md:text-base font-medium text-gray-800 leading-relaxed">
                  {analysis.stylistAdviceBn}
                </p>

                <div className="flex flex-wrap gap-2 pt-1 text-xs">
                  <span className="text-gray-500 font-medium">
                    Recommended Finish:
                  </span>
                  {analysis.recommendedMetals?.map((m) => (
                    <span
                      key={m}
                      className="bg-white border border-gray-200 px-2.5 py-0.5 rounded-full capitalize text-gray-700 font-medium"
                    >
                      {m}
                    </span>
                  ))}
                  {analysis.recommendedStones?.slice(0, 3).map((s) => (
                    <span
                      key={s}
                      className="bg-white border border-gray-200 px-2.5 py-0.5 rounded-full capitalize text-cyan-800 font-medium"
                    >
                      {s} stone
                    </span>
                  ))}
                </div>
              </div>

              {/* Matched Products Grid */}
              <div>
                <h3 className="font-bold text-gray-800 text-base mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  আপনার শাড়ির সাথে পারফেক্টলি ম্যাচ হওয়া জুয়েলারি (
                  {matchedProducts.length})
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  {matchedProducts.map((item) => {
                    const outOfStock = isProductOutOfStock(item);
                    const finalPrice =
                      (item?.price || 0) - (item?.discount || 0);

                    return (
                      <div
                        key={item._id}
                        className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition"
                      >
                        <div>
                          <Link
                            href={`/product/${item._id}`}
                            className="block relative aspect-square bg-gray-100 overflow-hidden"
                          >
                            <img
                              src={getMedia(item?.media?.name)}
                              alt={item.title}
                              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute top-2 left-2 bg-emerald-600 text-white text-[11px] font-bold px-2 py-0.5 rounded-full shadow">
                              {item.matchPercentage}% Match
                            </span>
                          </Link>

                          <div className="p-2.5 space-y-1">
                            <Link
                              href={`/product/${item._id}`}
                              className="font-semibold text-xs md:text-sm text-gray-800 hover:text-cyan-700 line-clamp-1"
                            >
                              {item.title}
                            </Link>
                            <p className="text-[11px] text-amber-700 font-medium truncate">
                              {item.matchReason}
                            </p>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-cyan-800 text-sm">
                                ৳{finalPrice}
                              </span>
                              {item.discount > 0 && (
                                <span className="text-xs text-gray-400 line-through">
                                  ৳{item.price}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="p-2.5 pt-0 space-y-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setTryOnProduct({
                                ...item,
                                media:
                                  item.allMedia?.length > 0
                                    ? item.allMedia
                                    : item.media
                                      ? [item.media]
                                      : [],
                              })
                            }
                            className="w-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold py-1.5 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                            Try It On with AI
                          </button>

                          {!outOfStock ? (
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleQuickCart(item, "cart")}
                                className="border border-cyan-700 text-cyan-700 hover:bg-cyan-700 hover:text-white text-[11px] font-semibold py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition"
                              >
                                <BsCartPlusFill />
                                Cart
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickCart(item, "buy")}
                                className="bg-cyan-700 hover:bg-cyan-800 text-white text-[11px] font-semibold py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition"
                              >
                                <IoBagSharp />
                                Buy
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="w-full bg-gray-200 text-gray-500 text-xs font-semibold py-1.5 rounded-lg cursor-not-allowed"
                            >
                              Stock Out
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Direct AI Try-On Modal from Saree Matcher results */}
      <AiJewelryTryOnModal
        open={!!tryOnProduct}
        onClose={() => setTryOnProduct(null)}
        product={tryOnProduct}
        mediaList={tryOnProduct?.media || []}
        isOutOfStock={isProductOutOfStock(tryOnProduct)}
        onAddToCart={() => handleQuickCart(tryOnProduct, "cart")}
        onBuyNow={() => handleQuickCart(tryOnProduct, "buy")}
      />
    </div>
  );
};

export default AiSareeStylistPage;
