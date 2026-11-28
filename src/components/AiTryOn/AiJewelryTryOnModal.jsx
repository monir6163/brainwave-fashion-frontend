"use client";

import getMedia from "@/utils/getMedia";
import { message } from "antd";
import {
  Camera,
  Check,
  Download,
  Move,
  RotateCcw,
  Sliders,
  Sparkles,
  Upload,
  X,
  ZoomIn,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BsCartPlusFill } from "react-icons/bs";
import { IoBagSharp } from "react-icons/io5";

/**
 * Self-Hosted AI Jewelry Virtual Try-On Modal
 * - Uses MediaPipe Face Landmarker (478 3D facial points) in the browser
 * - Auto-removes solid/light background from product jewelry photos
 * - Detects face, ears (left/right earlobes), neck/collarbone, and forehead (tikli)
 * - Side-by-Side Original vs AI Try-On Result + Interactive fine-tuning + Add to Cart / Buy Now
 */

const JEWELRY_MODES = [
  { key: "auto", label: "Auto Detect" },
  { key: "necklace", label: "Necklace / Set (গলার সেট)" },
  { key: "earrings", label: "Earrings / Jhumka (কানের দুল)" },
  { key: "tikli", label: "Tikli / Maang Tikka (টিকলি)" },
];

// Infer jewelry placement mode from product title/category/tags
const inferJewelryMode = (product) => {
  const text = [
    product?.title || "",
    product?.category?.name || "",
    product?.subCategory?.name || "",
    ...(product?.tags || []),
  ]
    .join(" ")
    .toLowerCase();

  if (
    text.includes("earring") ||
    text.includes("jhumka") ||
    text.includes("stud") ||
    text.includes("দুল") ||
    text.includes("ঝুমকা")
  ) {
    return "earrings";
  }
  if (
    text.includes("tikli") ||
    text.includes("tikka") ||
    text.includes("টিকলি") ||
    text.includes("সিঁথি")
  ) {
    return "tikli";
  }
  return "necklace";
};

// Load an HTMLImageElement with CORS enabled
const loadImageElement = (src) =>
  new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });

/**
 * Automatically removes uniform background (white/light/dark studio backdrop)
 * from the jewelry product image using corner-flood & luminance keying
 * so it composites naturally onto the customer's photo.
 */
const createTransparentJewelryCanvas = (img, tolerance = 46) => {
  const w = img.naturalWidth || img.width || 400;
  const h = img.naturalHeight || img.height || 400;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);

  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    // Sample 4 corners to determine the studio background color
    const corners = [
      0,
      (w - 1) * 4,
      (h - 1) * w * 4,
      ((h - 1) * w + (w - 1)) * 4,
    ];
    let bgR = 0,
      bgG = 0,
      bgB = 0;
    corners.forEach((idx) => {
      bgR += d[idx];
      bgG += d[idx + 1];
      bgB += d[idx + 2];
    });
    bgR /= 4;
    bgG /= 4;
    bgB /= 4;

    const thresh = tolerance;
    const softThresh = tolerance * 1.45;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];

      const dist = Math.sqrt(
        (r - bgR) * (r - bgR) +
          (g - bgG) * (g - bgG) +
          (b - bgB) * (b - bgB),
      );

      // Also key out near-pure white studio background
      const isNearWhite = r > 240 && g > 240 && b > 240;

      if (dist < thresh || isNearWhite) {
        d[i + 3] = 0;
      } else if (dist < softThresh) {
        const alphaRatio = (dist - thresh) / (softThresh - thresh);
        d[i + 3] = Math.round(d[i + 3] * alphaRatio);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch (e) {
    // If CORS blocks pixel manipulation, return raw image canvas
    console.warn("Background removal skipped due to CORS:", e);
  }
  return canvas;
};

// Singleton promise for MediaPipe FaceLandmarker
let faceLandmarkerPromise = null;
const getFaceLandmarker = async () => {
  if (typeof window === "undefined") return null;
  if (faceLandmarkerPromise) return faceLandmarkerPromise;

  faceLandmarkerPromise = (async () => {
    const vision = await import(
      /* webpackIgnore: true */
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs"
    );
    const { FaceLandmarker, FilesetResolver } = vision;
    const filesetResolver = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm",
    );
    return await FaceLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
      },
      runningMode: "IMAGE",
      numFaces: 1,
    });
  })();

  return faceLandmarkerPromise;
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
  const [userPhotoUrl, setUserPhotoUrl] = useState(null);
  const [userImgEl, setUserImgEl] = useState(null);
  const [jewelryCanvas, setJewelryCanvas] = useState(null);
  const [landmarks, setLandmarks] = useState(null);
  const [aiStatus, setAiStatus] = useState("idle"); // idle | analyzing | detected | fallback
  const [removeBg, setRemoveBg] = useState(true);
  const [bgTolerance, setBgTolerance] = useState(48);

  // Fine-tune adjustments so customer can tweak placement if needed
  const [scale, setScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [rotation, setRotation] = useState(0);

  // Camera capture support
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const resultCanvasRef = useRef(null);

  const effectiveMode =
    mode === "auto" ? inferJewelryMode(product) : mode;

  const activeMediaName =
    mediaList?.[selectedMediaIdx]?.name || product?.media?.[0]?.name;
  const activeJewelryUrl = getMedia(activeMediaName);

  // Load and process the selected product jewelry image
  useEffect(() => {
    if (!open || !activeJewelryUrl) return;
    let cancelled = false;
    loadImageElement(activeJewelryUrl)
      .then((img) => {
        if (cancelled) return;
        if (removeBg) {
          setJewelryCanvas(createTransparentJewelryCanvas(img, bgTolerance));
        } else {
          const c = document.createElement("canvas");
          c.width = img.naturalWidth || img.width;
          c.height = img.naturalHeight || img.height;
          c.getContext("2d").drawImage(img, 0, 0);
          setJewelryCanvas(c);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, activeJewelryUrl, removeBg, bgTolerance]);

  // Stop camera when modal closes
  useEffect(() => {
    if (!open && streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraActive(false);
    }
  }, [open]);

  // Run AI Face Landmark detection when user uploads/takes a photo
  const analyzeCustomerPhoto = async (dataUrl) => {
    setUserPhotoUrl(dataUrl);
    setAiStatus("analyzing");
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotation(0);

    try {
      const img = await loadImageElement(dataUrl);
      setUserImgEl(img);

      const landmarker = await getFaceLandmarker();
      if (landmarker) {
        const result = landmarker.detect(img);
        if (result?.faceLandmarks?.length > 0) {
          setLandmarks(result.faceLandmarks[0]);
          setAiStatus("detected");
          return;
        }
      }
      setLandmarks(null);
      setAiStatus("fallback");
    } catch (err) {
      console.warn("Face landmark fallback used:", err);
      setLandmarks(null);
      setAiStatus("fallback");
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      message.error("অনুগ্রহ করে একটি সঠিক ছবি আপলোড করুন");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => analyzeCustomerPhoto(reader.result);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } },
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
    // Mirror selfie camera
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, 0, 0, c.width, c.height);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    analyzeCustomerPhoto(c.toDataURL("image/jpeg", 0.92));
  };

  // Render the composite AI Try-On canvas whenever inputs or adjustments change
  useEffect(() => {
    if (!userImgEl || !resultCanvasRef.current) return;
    const canvas = resultCanvasRef.current;
    const ctx = canvas.getContext("2d");

    const W = userImgEl.naturalWidth || userImgEl.width || 600;
    const H = userImgEl.naturalHeight || userImgEl.height || 600;
    canvas.width = W;
    canvas.height = H;

    // 1. Draw original customer photo
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(userImgEl, 0, 0, W, H);

    if (!jewelryCanvas) return;

    const jW = jewelryCanvas.width;
    const jH = jewelryCanvas.height;
    const jAspect = jH / (jW || 1);

    // Compute anchor points from AI facial landmarks (or intelligent default positions)
    // Key MediaPipe landmarks:
    // 152 = chin bottom, 234 = left ear tragion, 454 = right ear tragion,
    // 177 = left earlobe area, 401 = right earlobe area, 10 = top forehead
    let headTiltRad = (rotation * Math.PI) / 180;
    let faceWidth = W * 0.42;

    if (landmarks && landmarks.length > 454) {
      const leftEar = landmarks[234];
      const rightEar = landmarks[454];
      const dx = (rightEar.x - leftEar.x) * W;
      const dy = (rightEar.y - leftEar.y) * H;
      faceWidth = Math.sqrt(dx * dx + dy * dy);
      headTiltRad += Math.atan2(dy, dx);
    }

    ctx.save();
    // Apply realistic drop shadow so jewelry blends with skin lighting
    ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
    ctx.shadowBlur = Math.max(4, W * 0.012);
    ctx.shadowOffsetY = Math.max(2, H * 0.006);

    const drawCentered = (cx, cy, drawW, drawH, angleRad) => {
      ctx.save();
      ctx.translate(cx + (offsetX / 100) * W, cy + (offsetY / 100) * H);
      ctx.rotate(angleRad);
      ctx.drawImage(jewelryCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    };

    if (effectiveMode === "necklace") {
      // Anchor below chin (landmark 152) on the neck/collarbone
      let neckX = W * 0.5;
      let neckY = H * 0.72;
      if (landmarks && landmarks[152]) {
        const chin = landmarks[152];
        neckX = chin.x * W;
        neckY = chin.y * H + faceWidth * 0.42;
      }
      const targetW = faceWidth * 1.18 * scale;
      const targetH = targetW * jAspect;
      drawCentered(neckX, neckY, targetW, targetH, headTiltRad);
    } else if (effectiveMode === "earrings") {
      // Anchor on both left & right earlobes
      let leftX = W * 0.28,
        leftY = H * 0.52;
      let rightX = W * 0.72,
        rightY = H * 0.52;

      if (landmarks && landmarks[177] && landmarks[401]) {
        const lEar = landmarks[177];
        const rEar = landmarks[401];
        leftX = lEar.x * W - faceWidth * 0.06;
        leftY = lEar.y * H + faceWidth * 0.08;
        rightX = rEar.x * W + faceWidth * 0.06;
        rightY = rEar.y * H + faceWidth * 0.08;
      }
      const earW = faceWidth * 0.34 * scale;
      const earH = earW * jAspect;
      drawCentered(leftX, leftY, earW, earH, headTiltRad);
      drawCentered(rightX, rightY, earW, earH, headTiltRad);
    } else if (effectiveMode === "tikli") {
      // Anchor at top center forehead (landmark 10)
      let foreheadX = W * 0.5;
      let foreheadY = H * 0.25;
      if (landmarks && landmarks[10]) {
        foreheadX = landmarks[10].x * W;
        foreheadY = landmarks[10].y * H - faceWidth * 0.05;
      }
      const tikliW = faceWidth * 0.36 * scale;
      const tikliH = tikliW * jAspect;
      drawCentered(foreheadX, foreheadY, tikliW, tikliH, headTiltRad);
    }

    ctx.restore();
  }, [
    userImgEl,
    jewelryCanvas,
    landmarks,
    effectiveMode,
    scale,
    offsetX,
    offsetY,
    rotation,
  ]);

  const downloadTryOnImage = () => {
    if (!resultCanvasRef.current) return;
    const link = document.createElement("a");
    link.download = `${product?.title || "jewelry"}-ai-tryon.png`;
    link.href = resultCanvasRef.current.toDataURL("image/png");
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
                AI Virtual Jewelry Try-On
              </h2>
              <p className="text-[11px] md:text-xs text-cyan-100">
                নিজের ছবি আপলোড করে দেখুন এই জুয়েলারিটি পরলে আপনাকে কেমন লাগবে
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
                    onClick={() => setSelectedMediaIdx(idx)}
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
                Jewelry Position:
              </span>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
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
          {!userPhotoUrl && !cameraActive && (
            <div className="border-2 border-dashed border-cyan-600/40 bg-cyan-50/40 rounded-2xl p-6 md:p-10 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-cyan-100 text-cyan-700 flex items-center justify-center mx-auto">
                <Sparkles className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base md:text-lg font-bold text-gray-800">
                  আপনার একটি পরিষ্কার সামনের ছবি আপলোড করুন
                </h3>
                <p className="text-xs md:text-sm text-gray-500 max-w-md mx-auto mt-1">
                  AI স্বয়ংক্রিয়ভাবে আপনার মুখ, কান ও গলা শনাক্ত করে{" "}
                  <span className="font-semibold text-cyan-800">
                    {product?.title}
                  </span>{" "}
                  বসিয়ে দেখাবে। (আপনার ছবিটি সার্ভারে সেভ করা হয় না)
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

          {/* Side-by-Side Comparison: Original vs AI Result */}
          {userPhotoUrl && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {aiStatus === "analyzing" && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-amber-50 text-amber-700 px-3 py-1 rounded-full border border-amber-200">
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                      AI মুখ, কান ও গলার অবস্থান শনাক্ত করছে...
                    </span>
                  )}
                  {aiStatus === "detected" && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
                      <Check className="w-3.5 h-3.5" />
                      AI সফলভাবে মুখ, কান ও গলার পয়েন্ট শনাক্ত করেছে
                    </span>
                  )}
                  {aiStatus === "fallback" && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-blue-50 text-blue-700 px-3 py-1 rounded-full border border-blue-200">
                      জুয়েলারি বসানো হয়েছে — নিচের স্লাইডার দিয়ে পজিশন অ্যাডজাস্ট করতে পারেন
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-cyan-700 hover:underline cursor-pointer flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" />
                    অন্য ছবি দিন
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={downloadTryOnImage}
                    className="text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save Photo
                  </button>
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
                      src={userPhotoUrl}
                      alt="Original customer"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                </div>

                {/* AI Result Canvas */}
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
                    <canvas
                      ref={resultCanvasRef}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                </div>
              </div>

              {/* Fine-tune Sliders (Scale, Position, Background cutout) */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-cyan-700" />
                    Fine-Tune Size & Position (পজিশন ও সাইজ নিখুঁত করুন)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setScale(1);
                      setOffsetX(0);
                      setOffsetY(0);
                      setRotation(0);
                    }}
                    className="text-xs text-gray-500 hover:text-cyan-700 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-gray-600 flex items-center gap-1">
                      <ZoomIn className="w-3 h-3" /> Size ({Math.round(scale * 100)}%)
                    </span>
                    <input
                      type="range"
                      min="0.4"
                      max="2.2"
                      step="0.05"
                      value={scale}
                      onChange={(e) => setScale(parseFloat(e.target.value))}
                      className="w-full accent-cyan-700"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-gray-600 flex items-center gap-1">
                      <Move className="w-3 h-3" /> Up / Down
                    </span>
                    <input
                      type="range"
                      min="-35"
                      max="35"
                      step="0.5"
                      value={offsetY}
                      onChange={(e) => setOffsetY(parseFloat(e.target.value))}
                      className="w-full accent-cyan-700"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-gray-600 flex items-center gap-1">
                      <Move className="w-3 h-3" /> Left / Right
                    </span>
                    <input
                      type="range"
                      min="-35"
                      max="35"
                      step="0.5"
                      value={offsetX}
                      onChange={(e) => setOffsetX(parseFloat(e.target.value))}
                      className="w-full accent-cyan-700"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-gray-600">
                      AI Background Cutout ({bgTolerance})
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={removeBg}
                        onChange={(e) => setRemoveBg(e.target.checked)}
                        className="accent-cyan-700"
                      />
                      <input
                        type="range"
                        min="15"
                        max="110"
                        value={bgTolerance}
                        disabled={!removeBg}
                        onChange={(e) =>
                          setBgTolerance(parseInt(e.target.value, 10))
                        }
                        className="w-full accent-cyan-700"
                      />
                    </div>
                  </label>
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
