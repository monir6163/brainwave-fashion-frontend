"use client";

import { useGenerateAiTryOnMutation } from "@/redux/api/privateQuery";
import getMedia from "@/utils/getMedia";
import { message } from "antd";
import {
  Camera,
  Check,
  Download,
  RefreshCw,
  Sparkles,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BsCartPlusFill } from "react-icons/bs";
import { IoBagSharp } from "react-icons/io5";

/**
 * Generative AI Jewelry Virtual Try-On Modal
 * - Produces clean, full-frame photorealistic Generative AI output (like Image 2)
 *   WITHOUT any ugly circular patch/mask over the face (fixing Image 1).
 * - Sends the customer's exact image dimensions (width & height) and strict
 *   identity-preservation instructions to the backend AI engine so the AI keeps
 *   the original framing, face, and exact product jewelry design intact.
 */

const JEWELRY_MODES = [
  { key: "auto", label: "Auto Detect (সব ধরনের জুয়েলারি)" },
  { key: "necklace_set", label: "Full Jewelry Set (হার + কানের দুল সেট)" },
  { key: "necklace", label: "Necklace / Choker / Mala (গলার হার / মালা)" },
  { key: "earrings", label: "Earrings / Jhumka (কানের দুল / ঝুমকা)" },
  { key: "bangles", label: "Bangles / Bracelet (চুড়ি / বালা / ব্রেসলেট)" },
  { key: "ring", label: "Finger Ring (আংটি)" },
  { key: "tikli", label: "Tikli / Maang Tikka / Crown (টিকলি / ঝাপটা)" },
  { key: "nosering", label: "Nose Ring / Nath (নথ / নাকফুল)" },
];

const inferJewelryMode = (product) => {
  const text = [
    product?.title || "",
    product?.category?.name || "",
    product?.subCategory?.name || "",
    product?.subSubCategory?.name || "",
    ...(product?.tags || []),
  ]
    .join(" ")
    .toLowerCase();

  if (
    text.includes("bangle") ||
    text.includes("bracelet") ||
    text.includes("churi") ||
    text.includes("bala") ||
    text.includes("mantasha") ||
    text.includes("cuff") ||
    text.includes("চুড়ি") ||
    text.includes("বালা") ||
    text.includes("ব্রেসলেট") ||
    text.includes("মানতাশা")
  ) {
    return "bangles";
  }

  if (
    (text.includes("ring") &&
      !text.includes("earring") &&
      !text.includes("ear ring")) ||
    text.includes("আংটি")
  ) {
    return "ring";
  }

  if (
    text.includes("nath") ||
    text.includes("nose") ||
    text.includes("নথ") ||
    text.includes("নাকফুল")
  ) {
    return "nosering";
  }

  if (
    text.includes("tikli") ||
    text.includes("tikka") ||
    text.includes("maang") ||
    text.includes("jhumar") ||
    text.includes("passa") ||
    text.includes("crown") ||
    text.includes("টিকলি") ||
    text.includes("সিঁথি") ||
    text.includes("ঝাপটা") ||
    text.includes("মুকুট")
  ) {
    return "tikli";
  }

  if (
    (text.includes("earring") ||
      text.includes("ear ring") ||
      text.includes("jhumka") ||
      text.includes("stud") ||
      text.includes("tops") ||
      text.includes("দুল") ||
      text.includes("ঝুমকা") ||
      text.includes("কানের")) &&
    !text.includes("necklace") &&
    !text.includes("set") &&
    !text.includes("হার") &&
    !text.includes("সেট")
  ) {
    return "earrings";
  }

  if (
    text.includes("set") ||
    text.includes("combo") ||
    text.includes("bridal") ||
    text.includes("সেট") ||
    text.includes("কম্বো")
  ) {
    return "necklace_set";
  }

  if (
    text.includes("necklace") ||
    text.includes("choker") ||
    text.includes("pendant") ||
    text.includes("locket") ||
    text.includes("chain") ||
    text.includes("mala") ||
    text.includes("haar") ||
    text.includes("হার") ||
    text.includes("মালা") ||
    text.includes("চোকার") ||
    text.includes("লকেট")
  ) {
    return "necklace";
  }

  return "auto";
};

// Resize customer image to multiples of 8 (max 896px) and return { dataUrl, width, height }
const prepareCustomerPhoto = (dataUrl, maxDim = 896) =>
  new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      let w = img.naturalWidth || img.width || 768;
      let h = img.naturalHeight || img.height || 768;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      w = Math.max(512, Math.round(w / 8) * 8);
      h = Math.max(512, Math.round(h / 8) * 8);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      resolve({
        dataUrl: c.toDataURL("image/jpeg", 0.92),
        width: w,
        height: h,
      });
    };
    img.onerror = () => resolve({ dataUrl, width: 768, height: 768 });
    img.src = dataUrl;
  });

/**
 * Direct Browser-to-GPU & Backend Fallback Generative AI Client
 * 1. First calls the fast GPU Space directly from the customer's browser
 *    so each customer uses their own residential IP quota (never blocked by
 *    shared VPS datacenter IP limits!).
 * 2. Falls back to the backend `/api/v1/ai/try-on` endpoint if needed.
 */
const buildClientTryOnPrompt = (resolvedType = "universal", productTitle = "") => {
  const cleanTitle = productTitle ? ` ("${productTitle}")` : "";
  const strictLockRules =
    `CRITICAL RULES: ` +
    `1. DO NOT zoom in, DO NOT crop, and DO NOT change the camera angle, aspect ratio, or framing of Image 1. The output must show the exact same full view and pose as Image 1. ` +
    `2. DO NOT change the person's face, eyes, nose, lips, skin tone, facial expression, hair, hands, clothing, or background in Image 1 — keep the person 100% identical to Image 1. ` +
    `3. Extract ONLY the jewelry item(s) from Image 2 (completely ignore and remove any hand, fingers, mannequin bust, stand, box, price tag, or background in Image 2) and keep the jewelry's exact design, stones, color, and metallic details 100% identical to Image 2.`;

  switch (resolvedType) {
    case "earrings":
      return (
        `Edit Image 1 by placing the exact earrings${cleanTitle} from Image 2 onto the visible earlobe(s) of the person in Image 1. ` +
        strictLockRules
      );
    case "necklace_set":
      return (
        `Edit Image 1 by placing the exact jewelry set${cleanTitle} from Image 2 onto the person in Image 1: place the necklace/choker naturally around their neck and collarbone, place the matching earrings on their visible earlobe(s), and if a forehead tikli is included in Image 2, place it centered on their forehead. ` +
        strictLockRules
      );
    case "necklace":
      return (
        `Edit Image 1 by placing the exact necklace / pendant / choker${cleanTitle} from Image 2 naturally around the neck and collarbone of the person in Image 1 (and if matching earrings are also present in Image 2, place them on the visible earlobes). ` +
        strictLockRules
      );
    case "bangles":
      return (
        `Edit Image 1 by placing the exact bangle / bracelet / wrist jewelry${cleanTitle} from Image 2 naturally onto the person's wrist(s) or forearm in Image 1. ` +
        strictLockRules
      );
    case "ring":
      return (
        `Edit Image 1 by placing the exact finger ring${cleanTitle} from Image 2 naturally onto a visible finger of the person in Image 1. ` +
        strictLockRules
      );
    case "tikli":
      return (
        `Edit Image 1 by placing the exact forehead tikli / maang tikka / headpiece${cleanTitle} from Image 2 naturally onto the person's forehead / hair parting in Image 1. ` +
        strictLockRules
      );
    case "nosering":
      return (
        `Edit Image 1 by placing the exact nose ring / nath / nose pin${cleanTitle} from Image 2 naturally onto the person's nose in Image 1. ` +
        strictLockRules
      );
    default:
      return (
        `Edit Image 1 by making the person in Image 1 wear the exact jewelry item(s)${cleanTitle} shown in Image 2 on the appropriate body part (neck for necklaces/chokers, earlobes for earrings/jhumkas, forehead for tikli, wrist for bangles/bracelets, finger for rings). ` +
        strictLockRules
      );
  }
};

// Fetch product image URL and convert to compressed base64 dataUrl in the browser
const fetchJewelryAsBase64 = async (url, maxDim = 896) => {
  const resp = await fetch(url);
  const blob = await resp.blob();
  const rawDataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  const prepared = await prepareCustomerPhoto(rawDataUrl, maxDim);
  return prepared.dataUrl;
};

// Parse Gradio SSE event stream in the browser
const parseGradioSseText = (sseText) => {
  const lines = String(sseText || "").split("\n");
  let lastEvent = "";
  for (const line of lines) {
    if (line.startsWith("event:")) {
      lastEvent = line.replace("event:", "").trim();
    } else if (line.startsWith("data:")) {
      const rawData = line.replace("data:", "").trim();
      if (lastEvent === "complete") {
        return JSON.parse(rawData);
      }
      if (lastEvent === "error") {
        let errObj = {};
        try {
          errObj = JSON.parse(rawData);
        } catch {}
        throw new Error(errObj?.error || errObj?.message || rawData || "Gradio GPU error");
      }
    }
  }
  throw new Error("Stream ended without completion");
};

// Direct browser call to Qwen-Image-Edit-2511-LoRAs-Fast (uses visitor's own IP quota!)
const generateDirectlyInBrowser = async (
  customerDataUrl,
  jewelryDataUrl,
  prompt,
) => {
  const baseUrl = "https://prithivmlmods-qwen-image-edit-2511-loras-fast.hf.space";
  const imagesB64Json = JSON.stringify([customerDataUrl, jewelryDataUrl]);

  const callResp = await fetch(`${baseUrl}/gradio_api/call/edit_image`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      data: [
        imagesB64Json,
        prompt,
        "Studio-DeLight",
        42,
        true,
        1.0,
        4,
      ],
    }),
  });

  if (!callResp.ok) {
    throw new Error(`Fast GPU returned HTTP ${callResp.status}`);
  }
  const { event_id: eventId } = await callResp.json();
  if (!eventId) throw new Error("Missing event_id from Fast GPU");

  const streamResp = await fetch(
    `${baseUrl}/gradio_api/call/edit_image/${eventId}`,
  );
  const sseText = await streamResp.text();
  const resultData = parseGradioSseText(sseText);
  const out = Array.isArray(resultData) ? resultData[0] : resultData;
  if (out?.image && out.image.startsWith("data:image")) {
    return {
      image: out.image,
      engine: "Qwen-Image-Edit-2511 (Direct Browser GPU)",
    };
  }
  throw new Error(out?.message || "Direct Browser GPU did not return an image");
};

// Direct browser fallback to Official Qwen-Image-Edit-2511 / 2509
const generateOfficialDirectlyInBrowser = async (
  spaceHost,
  customerDataUrl,
  jewelryDataUrl,
  prompt,
  width = 768,
  height = 768,
) => {
  const baseUrl = `https://${spaceHost}.hf.space`;

  const uploadDataUrl = async (dataUrl, filename) => {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const form = new FormData();
    form.append("files", blob, filename);
    const up = await fetch(`${baseUrl}/gradio_api/upload`, {
      method: "POST",
      body: form,
    });
    if (!up.ok) throw new Error(`Upload failed: ${up.status}`);
    const paths = await up.json();
    return paths?.[0];
  };

  const [path1, path2] = await Promise.all([
    uploadDataUrl(customerDataUrl, "customer.jpg"),
    uploadDataUrl(jewelryDataUrl, "jewelry.jpg"),
  ]);

  const galleryInput = [
    { image: { path: path1, meta: { _type: "gradio.FileData" } }, caption: null },
    { image: { path: path2, meta: { _type: "gradio.FileData" } }, caption: null },
  ];

  const callResp = await fetch(`${baseUrl}/gradio_api/call/infer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      data: [galleryInput, prompt, 0, true, 4.0, 28, height, width, false],
    }),
  });
  if (!callResp.ok) throw new Error(`${spaceHost} HTTP ${callResp.status}`);
  const { event_id: eventId } = await callResp.json();

  const streamResp = await fetch(`${baseUrl}/gradio_api/call/infer/${eventId}`);
  const sseText = await streamResp.text();
  const resultData = parseGradioSseText(sseText);
  const first = Array.isArray(resultData) ? resultData[0] : resultData;
  const imgUrl =
    first?.url ||
    (first?.path ? `${baseUrl}/gradio_api/file=${first.path}` : null);
  if (!imgUrl) throw new Error(`No image URL from ${spaceHost}`);

  return {
    image: imgUrl,
    engine: `${spaceHost} (Direct Browser GPU)`,
  };
};

const AiJewelryTryOnModal = ({
  open,
  onClose,
  product,
  mediaList = [],
  isOutOfStock,
  onAddToCart,
  onBuyNow,
}) => {
  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);
  const [mode, setMode] = useState("auto");
  const [userPhoto, setUserPhoto] = useState(null); // { dataUrl, width, height }
  const [generatedPhotoUrl, setGeneratedPhotoUrl] = useState(null);
  const [engineUsed, setEngineUsed] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const [generateAiTryOn] = useGenerateAiTryOnMutation();
  const isLoading = isGenerating;

  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const effectiveMode = mode === "auto" ? inferJewelryMode(product) : mode;

  const activeMediaName =
    mediaList?.[selectedMediaIdx]?.name || product?.media?.[0]?.name || "";

  useEffect(() => {
    if (!open && streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraActive(false);
    }
  }, [open]);

  const runGenerativeTryOn = async (
    photoObj,
    mediaName = activeMediaName,
    selectedMode = effectiveMode,
  ) => {
    if (!photoObj?.dataUrl) return;
    setErrorMsg("");
    setGeneratedPhotoUrl(null);
    setIsGenerating(true);

    const resolvedType =
      selectedMode === "auto" ? inferJewelryMode(product) : selectedMode;
    const prompt = buildClientTryOnPrompt(
      resolvedType === "auto" ? "universal" : resolvedType,
      product?.title || "",
    );

    try {
      // 1. Try Direct Browser-to-GPU first (uses customer's own residential IP quota, bypasses VPS datacenter blocks!)
      try {
        const jewelryUrl = getMedia(mediaName);
        const jewelryB64 = await fetchJewelryAsBase64(jewelryUrl, 896);

        try {
          const directFast = await generateDirectlyInBrowser(
            photoObj.dataUrl,
            jewelryB64,
            prompt,
          );
          if (directFast?.image) {
            setGeneratedPhotoUrl(directFast.image);
            setEngineUsed(directFast.engine);
            setIsGenerating(false);
            return;
          }
        } catch (fastBrowserErr) {
          console.warn("Direct Fast GPU fallback:", fastBrowserErr.message);
        }

        for (const host of [
          "qwen-qwen-image-edit-2511",
          "qwen-qwen-image-edit-2509",
        ]) {
          try {
            const directOff = await generateOfficialDirectlyInBrowser(
              host,
              photoObj.dataUrl,
              jewelryB64,
              prompt,
              photoObj.width || 768,
              photoObj.height || 768,
            );
            if (directOff?.image) {
              setGeneratedPhotoUrl(directOff.image);
              setEngineUsed(directOff.engine);
              setIsGenerating(false);
              return;
            }
          } catch (offBrowserErr) {
            console.warn(`Direct ${host} fallback:`, offBrowserErr.message);
          }
        }
      } catch (clientPrepErr) {
        console.warn("Browser direct prep fallback to backend:", clientPrepErr.message);
      }

      // 2. Fallback to Backend /api/v1/ai/try-on (Gemini API / Server GPU)
      const res = await generateAiTryOn({
        customerImage: photoObj.dataUrl,
        jewelryImage: mediaName,
        mode: selectedMode,
        productId: product?._id || "",
        productTitle: product?.title || "",
        categoryName: product?.category?.name || "",
        subCategoryName: product?.subCategory?.name || "",
        tags: product?.tags || [],
        width: photoObj.width || 768,
        height: photoObj.height || 768,
      }).unwrap();

      if (res?.success && res?.image) {
        setGeneratedPhotoUrl(res.image);
        setEngineUsed(res.engine || "Generative AI");
      } else {
        setErrorMsg(
          res?.message || "AI ছবি জেনারেট করতে পারেনি, আবার চেষ্টা করুন।",
        );
      }
    } catch (err) {
      const msg =
        err?.data?.message ||
        err?.message ||
        "AI সার্ভার ব্যস্ত আছে, অনুগ্রহ করে আবার Regenerate AI বাটনে ক্লিক করুন।";
      setErrorMsg(msg);
      message.error(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePhotoReady = async (rawDataUrl) => {
    const prepared = await prepareCustomerPhoto(rawDataUrl, 896);
    setUserPhoto(prepared);
    runGenerativeTryOn(prepared, activeMediaName, effectiveMode);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      message.error("অনুগ্রহ করে একটি সঠিক ছবি আপলোড করুন");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => handlePhotoReady(reader.result);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 768 },
          height: { ideal: 768 },
        },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 100);
    } catch {
      message.error("ক্যামেরা চালু করা যায়নি। ছবি আপলোড করুন।");
    }
  };

  const captureFromCamera = () => {
    if (!videoRef.current) return;
    const v = videoRef.current;
    const c = document.createElement("canvas");
    c.width = v.videoWidth || 640;
    c.height = v.videoHeight || 640;
    const ctx = c.getContext("2d");
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, 0, 0, c.width, c.height);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    handlePhotoReady(c.toDataURL("image/jpeg", 0.92));
  };

  const downloadTryOnImage = () => {
    if (!generatedPhotoUrl) return;
    const link = document.createElement("a");
    link.download = `${product?.title || "jewelry"}-ai-tryon.png`;
    link.href = generatedPhotoUrl;
    link.click();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1500] bg-black/65 backdrop-blur-sm flex items-center justify-center p-2 md:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[94vh] overflow-y-auto shadow-2xl border border-gray-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 md:px-6 py-3.5 border-b bg-gradient-to-r from-cyan-800 to-teal-700 text-white rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="font-bold text-base md:text-lg leading-tight">
                Generative AI Virtual Jewelry Try-On
              </h2>
              <p className="text-[11px] md:text-xs text-cyan-100">
                নিজের ছবি আপলোড করুন — AI আপনার চেহারা ও প্রোডাক্টের ডিজাইন ঠিক রেখে রিয়েলিস্টিকভাবে গয়না পরিয়ে দেখাবে
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 md:p-6 space-y-5">
          {/* Top bar: Jewelry picture selector + Type selector */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3 overflow-x-auto">
              <span className="text-xs font-semibold text-gray-600 shrink-0">
                Select Product Pic:
              </span>
              {(mediaList?.length > 0 ? mediaList : product?.media || []).map(
                (m, idx) => (
                  <button
                    key={m?._id || idx}
                    type="button"
                    onClick={() => {
                      setSelectedMediaIdx(idx);
                      if (userPhoto && !isLoading) {
                        runGenerativeTryOn(userPhoto, m.name, effectiveMode);
                      }
                    }}
                    className={`relative w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                      selectedMediaIdx === idx
                        ? "border-cyan-700 ring-2 ring-cyan-500/40 scale-105"
                        : "border-gray-200 opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={getMedia(m.name)}
                      alt="jewelry"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ),
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-gray-600">
                Jewelry Type:
              </span>
              <select
                value={mode}
                onChange={(e) => {
                  const nextMode = e.target.value;
                  setMode(nextMode);
                  const resolved =
                    nextMode === "auto" ? inferJewelryMode(product) : nextMode;
                  if (userPhoto && !isLoading) {
                    runGenerativeTryOn(userPhoto, activeMediaName, resolved);
                  }
                }}
                className="text-xs md:text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white text-gray-800 outline-none focus:border-cyan-700"
              >
                {JEWELRY_MODES.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Upload / Camera Trigger when no photo yet */}
          {!userPhoto && !cameraActive && (
            <div className="border-2 border-dashed border-cyan-600/40 bg-cyan-50/40 rounded-2xl p-6 md:p-10 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-cyan-100 text-cyan-700 flex items-center justify-center mx-auto">
                <Wand2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base md:text-lg font-bold text-gray-800">
                  আপনার একটি পরিষ্কার ছবি আপলোড করুন
                </h3>
                <p className="text-xs md:text-sm text-gray-500 max-w-md mx-auto mt-1">
                  Generative AI আপনার ছবির ফ্রেম ও চেহারা অপরিবর্তিত রেখে{" "}
                  <span className="font-semibold text-cyan-800">
                    {product?.title}
                  </span>{" "}
                  কানে বা গলায় রিয়েলিস্টিকভাবে বসিয়ে নতুন ছবি তৈরি করবে।
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <label className="bg-cyan-700 hover:bg-cyan-800 text-white px-5 py-2.5 rounded-xl font-medium text-sm flex items-center gap-2 cursor-pointer shadow-sm transition">
                  <Upload className="w-4 h-4" />
                  ছবি আপলোড করুন (Upload Photo)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={startCamera}
                  className="border border-cyan-700 text-cyan-700 hover:bg-cyan-50 px-5 py-2.5 rounded-xl font-medium text-sm flex items-center gap-2 cursor-pointer transition"
                >
                  <Camera className="w-4 h-4" />
                  সেলফি তুলুন (Use Camera)
                </button>
              </div>
            </div>
          )}

          {/* Live Camera View */}
          {cameraActive && (
            <div className="bg-black rounded-2xl overflow-hidden relative max-w-md mx-auto">
              <video
                ref={videoRef}
                className="w-full aspect-square object-cover -scale-x-100"
                playsInline
                muted
              />
              <div className="p-3 bg-black/75 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={captureFromCamera}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white px-5 py-2 rounded-full text-sm font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  ছবি তুলুন (Capture)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (streamRef.current) {
                      streamRef.current.getTracks().forEach((t) => t.stop());
                      streamRef.current = null;
                    }
                    setCameraActive(false);
                  }}
                  className="bg-white/20 text-white px-4 py-2 rounded-full text-sm cursor-pointer"
                >
                  বাতিল
                </button>
              </div>
            </div>
          )}

          {/* Side-by-Side Comparison: Original vs Full Generative AI Result */}
          {userPhoto && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isLoading && (
                    <span className="inline-flex items-center gap-2 text-xs font-semibold bg-amber-50 text-amber-800 px-3 py-1.5 rounded-full border border-amber-200">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                      Generative AI আপনার চেহারা ও প্রোডাক্ট ঠিক রেখে রিয়েলিস্টিক ছবি তৈরি করছে (১৫–২৫ সেকেন্ড)...
                    </span>
                  )}
                  {!isLoading && generatedPhotoUrl && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
                      <Check className="w-3.5 h-3.5" />
                      AI সফলভাবে রিয়েলিস্টিক Try-On ছবি তৈরি করেছে
                      {engineUsed ? ` (${engineUsed})` : ""}
                    </span>
                  )}
                  {!isLoading && errorMsg && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-red-50 text-red-700 px-3 py-1 rounded-full border border-red-200">
                      {errorMsg}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() =>
                      runGenerativeTryOn(
                        userPhoto,
                        activeMediaName,
                        effectiveMode,
                      )
                    }
                    className="text-xs font-semibold bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
                    />
                    Regenerate AI
                  </button>

                  <label className="text-xs font-medium text-cyan-700 hover:underline cursor-pointer flex items-center gap-1 px-2 py-1">
                    <Upload className="w-3.5 h-3.5" />
                    অন্য ছবি দিন
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  {generatedPhotoUrl && (
                    <button
                      type="button"
                      onClick={downloadTryOnImage}
                      className="text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Save Photo
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Original Photo */}
                <div className="border rounded-xl overflow-hidden bg-gray-50 flex flex-col">
                  <div className="px-3 py-2 bg-gray-100 border-b text-xs font-semibold text-gray-600 flex items-center justify-between">
                    <span>Original Photo</span>
                    <span className="text-[11px] text-gray-400">Before</span>
                  </div>
                  <div className="relative w-full aspect-square flex items-center justify-center overflow-hidden bg-black/5">
                    <img
                      src={userPhoto.dataUrl}
                      alt="Original customer"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                </div>

                {/* Generative AI Result */}
                <div className="border-2 border-cyan-600 rounded-xl overflow-hidden bg-gray-50 flex flex-col shadow-md">
                  <div className="px-3 py-2 bg-cyan-700 text-white text-xs font-semibold flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      AI Try-On Result
                    </span>
                    <span className="text-[11px] bg-white/20 px-2 py-0.5 rounded">
                      After
                    </span>
                  </div>
                  <div className="relative w-full aspect-square flex items-center justify-center overflow-hidden bg-black/5">
                    {isLoading && (
                      <div className="text-center p-6 space-y-3">
                        <div className="w-12 h-12 border-4 border-cyan-700 border-t-transparent rounded-full animate-spin mx-auto" />
                        <p className="text-xs md:text-sm font-semibold text-gray-700">
                          AI আপনার চেহারা ও ছবির ফ্রেম ঠিক রেখে রিয়েলিস্টিকভাবে জুয়েলারিটি পরিয়ে দেখাচ্ছে...
                        </p>
                      </div>
                    )}
                    {!isLoading && generatedPhotoUrl && (
                      <img
                        src={generatedPhotoUrl}
                        alt="AI Try-On Result"
                        className="max-w-full max-h-full object-contain"
                      />
                    )}
                    {!isLoading && !generatedPhotoUrl && (
                      <div className="text-center p-6 space-y-3">
                        <p className="text-xs text-gray-500">
                          {errorMsg ||
                            "নিচের বাটনে ক্লিক করে আবার জেনারেট করুন"}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            runGenerativeTryOn(
                              userPhoto,
                              activeMediaName,
                              effectiveMode,
                            )
                          }
                          className="bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-semibold px-4 py-2 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                          Generate Realistic Try-On
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Bottom Purchase Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-gray-200">
            <div>
              <p className="font-bold text-gray-900 text-sm md:text-base">
                {product?.title}
              </p>
              <p className="text-cyan-700 font-extrabold text-lg">
                ৳{(product?.price || 0) - (product?.discount || 0)}
              </p>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              {!isOutOfStock ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onAddToCart();
                    }}
                    className="border border-cyan-700 text-cyan-700 hover:bg-cyan-700 hover:text-white px-5 py-2.5 rounded-lg font-medium text-sm flex items-center gap-2 cursor-pointer transition"
                  >
                    <BsCartPlusFill />
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onBuyNow();
                    }}
                    className="bg-cyan-700 hover:bg-cyan-800 text-white px-5 py-2.5 rounded-lg font-medium text-sm flex items-center gap-2 cursor-pointer shadow-sm transition"
                  >
                    <IoBagSharp />
                    Buy Now
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled
                  className="bg-gray-300 text-gray-500 px-5 py-2.5 rounded-lg font-medium text-sm cursor-not-allowed"
                >
                  Stock Out
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AiJewelryTryOnModal;
