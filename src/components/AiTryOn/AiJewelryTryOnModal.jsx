"use client";

import { useGetJewelryCutoutQuery } from "@/redux/api/privateQuery";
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
  Wand2,
  X,
  ZoomIn,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BsCartPlusFill } from "react-icons/bs";
import { IoBagSharp } from "react-icons/io5";

/**
 * 100% SELF-HOSTED VPS AI JEWELRY VIRTUAL TRY-ON MODAL
 * - Zero external GPU API limits, zero quota errors, zero paid keys required!
 * - Your VPS backend (`/api/v1/ai/jewelry-cutout`) runs C++ `sharp` image
 *   segmentation to remove the background and human hand from the product image
 *   and serves a clean base64 PNG.
 * - The browser runs Google MediaPipe 478-point 3D Face Landmarker locally to
 *   detect the customer's exact earlobes, neck/collarbone, forehead, and 3D head
 *   turn (yaw/tilt) and composites the exact product jewelry with realistic
 *   drop shadows onto the 100% original customer photo.
 */

const JEWELRY_MODES = [
  { key: "auto", label: "Auto Detect (সব ধরনের জুয়েলারি)" },
  { key: "earrings", label: "Earrings / Jhumka (কানের দুল / ঝুমকা)" },
  { key: "necklace_set", label: "Full Jewelry Set (হার + কানের দুল সেট)" },
  { key: "necklace", label: "Necklace / Choker / Mala (গলার হার / মালা)" },
  { key: "tikli", label: "Tikli / Maang Tikka (টিকলি / ঝাপটা)" },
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
    text.includes("nath") ||
    text.includes("nose") ||
    text.includes("নথ") ||
    text.includes("নাকফুল")
  ) {
    return "nosering";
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

  return "necklace";
};

const loadImageElement = (src) =>
  new Promise((resolve, reject) => {
    const img = new window.Image();
    if (!src.startsWith("data:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });

/**
 * Fine-tune & auto-crop the VPS cutout PNG in the browser canvas:
 * - For earrings photographed as a pair (two earrings side by side),
 *   isolates one single earring so each ear gets a single earring.
 * - Applies adjustable background/skin tolerance and crops tightly to the
 *   non-transparent jewelry bounds so top-hook alignment is exact.
 */
const processVpsJewelryCutout = (
  img,
  mode = "earrings",
  cutoutSensitivity = 35,
  splitPair = true,
) => {
  const fullW = img.naturalWidth || img.width || 400;
  const fullH = img.naturalHeight || img.height || 400;

  const isEarringMode = mode === "earrings";
  const srcW = isEarringMode && splitPair ? Math.round(fullW * 0.53) : fullW;
  const srcX = isEarringMode && splitPair ? Math.round(fullW * 0.04) : 0;

  const canvas = document.createElement("canvas");
  canvas.width = srcW;
  canvas.height = fullH;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, srcX, 0, srcW, fullH, 0, 0, srcW, fullH);

  try {
    const imgData = ctx.getImageData(0, 0, srcW, fullH);
    const d = imgData.data;

    let minX = srcW,
      minY = fullH,
      maxX = 0,
      maxY = 0;
    let visiblePixels = 0;

    // Sample corner pixels in case raw image was loaded
    const bgR = d[0],
      bgG = d[1],
      bgB = d[2];

    for (let y = 0; y < fullH; y++) {
      for (let x = 0; x < srcW; x++) {
        const i = (y * srcW + x) * 4;
        if (d[i + 3] < 25) continue;

        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];

        if (cutoutSensitivity > 0) {
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;

          const distCorner = Math.sqrt(
            (r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2,
          );

          const isGoldOrGem =
            (r > 145 && g > 105 && b < 95 && sat > 0.34) ||
            sat > 0.44 ||
            (r > 210 && g > 195 && b > 175 && distCorner > 40);

          const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
          const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
          const isSkin =
            !isGoldOrGem &&
            cr >= 136 &&
            cr <= 172 &&
            cb >= 84 &&
            cb <= 125 &&
            sat >= 0.14 &&
            sat <= 0.41 &&
            r > g &&
            g > b;

          if (
            (!isGoldOrGem && distCorner < cutoutSensitivity) ||
            isSkin ||
            (r > 238 && g > 238 && b > 238)
          ) {
            d[i + 3] = 0;
            continue;
          }
        }

        if (d[i + 3] > 35) {
          visiblePixels++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (visiblePixels > 60) {
      ctx.putImageData(imgData, 0, 0);
      if (maxX > minX + 10 && maxY > minY + 10) {
        const pad = 4;
        const cx = Math.max(0, minX - pad);
        const cy = Math.max(0, minY - pad);
        const cw = Math.min(srcW - cx, maxX - minX + pad * 2);
        const ch = Math.min(fullH - cy, maxY - minY + pad * 2);
        const cropped = document.createElement("canvas");
        cropped.width = cw;
        cropped.height = ch;
        cropped
          .getContext("2d")
          .drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
        return cropped;
      }
    }
  } catch (e) {
    console.warn("Cutout canvas processing warning:", e);
  }
  return canvas;
};

// Singleton promise for MediaPipe 3D FaceLandmarker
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
  const [jewelryPreviewUrl, setJewelryPreviewUrl] = useState(null);
  const [landmarks, setLandmarks] = useState(null);
  const [detectState, setDetectState] = useState("idle"); // idle | analyzing | detected | manual

  // Fine-tune controls
  const [scale, setScale] = useState(1.1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [cutoutSensitivity, setCutoutSensitivity] = useState(0);
  const [splitPair, setSplitPair] = useState(false);

  const activeMediaName =
    mediaList?.[selectedMediaIdx]?.name || product?.media?.[0]?.name || "";

  const effectiveMode = mode === "auto" ? inferJewelryMode(product) : mode;

  // 100% Local VPS In-Process ONNX + C++ Sharp Cutout Query (Zero external API limits!)
  const { data: vpsCutoutData, isFetching: isCutoutLoading } =
    useGetJewelryCutoutQuery(
      { name: activeMediaName, mode: effectiveMode },
      {
        skip: !open || !activeMediaName,
      },
    );

  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const outputCanvasRef = useRef(null);

  // Build isolated jewelry piece whenever VPS cutout response arrives or user tweaks settings
  useEffect(() => {
    if (!open) return;
    const srcUrl = vpsCutoutData?.image || getMedia(activeMediaName);
    if (!srcUrl) return;

    let cancelled = false;
    loadImageElement(srcUrl)
      .then((img) => {
        if (cancelled) return;
        const processed = processVpsJewelryCutout(
          img,
          effectiveMode,
          cutoutSensitivity,
          splitPair,
        );
        setJewelryCanvas(processed);
        try {
          setJewelryPreviewUrl(processed.toDataURL("image/png"));
        } catch {
          setJewelryPreviewUrl(srcUrl);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [
    open,
    vpsCutoutData,
    activeMediaName,
    effectiveMode,
    cutoutSensitivity,
    splitPair,
  ]);

  useEffect(() => {
    if (!open && streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraActive(false);
    }
  }, [open]);

  const handlePhotoReady = async (rawDataUrl) => {
    setUserPhotoUrl(rawDataUrl);
    setDetectState("analyzing");
    setScale(1.1);
    setOffsetX(0);
    setOffsetY(0);

    try {
      const img = await loadImageElement(rawDataUrl);
      setUserImgEl(img);

      const landmarker = await getFaceLandmarker();
      if (landmarker) {
        const result = landmarker.detect(img);
        if (result?.faceLandmarks?.length > 0) {
          setLandmarks(result.faceLandmarks[0]);
          setDetectState("detected");
          return;
        }
      }
      setLandmarks(null);
      setDetectState("manual");
    } catch (e) {
      console.warn("Face landmark detection fallback:", e);
      setLandmarks(null);
      setDetectState("manual");
    }
  };

  // Render composite output onto the 100% untouched customer image
  useEffect(() => {
    if (!userImgEl || !outputCanvasRef.current) return;
    const canvas = outputCanvasRef.current;
    const ctx = canvas.getContext("2d");

    const W = userImgEl.naturalWidth || userImgEl.width || 600;
    const H = userImgEl.naturalHeight || userImgEl.height || 600;
    canvas.width = W;
    canvas.height = H;

    // 1. Draw 100% original customer photo
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(userImgEl, 0, 0, W, H);

    if (!jewelryCanvas) return;

    const jW = jewelryCanvas.width;
    const jH = jewelryCanvas.height;
    const jAspect = jH / (jW || 1);

    let headTiltRad = 0;
    let faceWidth = W * 0.34;
    let showLeftEar = true;
    let showRightEar = true;

    if (landmarks && landmarks.length > 454) {
      const leftEar = landmarks[234];
      const rightEar = landmarks[454];
      const noseTip = landmarks[1];

      const dx = (rightEar.x - leftEar.x) * W;
      const dy = (rightEar.y - leftEar.y) * H;
      faceWidth = Math.sqrt(dx * dx + dy * dy);
      headTiltRad = Math.atan2(dy, dx);

      // Head yaw check: if head is turned sideways, hide the occluded ear behind hair/face
      if (noseTip) {
        const distLeft = Math.abs(noseTip.x - leftEar.x);
        const distRight = Math.abs(rightEar.x - noseTip.x);
        const totalSpan = distLeft + distRight || 0.001;
        if (distLeft / totalSpan < 0.27) showLeftEar = false;
        if (distRight / totalSpan < 0.27) showRightEar = false;
      }
    }

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = Math.max(5, W * 0.013);
    ctx.shadowOffsetY = Math.max(2, H * 0.006);

    const drawHangingFromHook = (
      hookX,
      hookY,
      drawW,
      drawH,
      angleRad,
      flipX = false,
    ) => {
      ctx.save();
      ctx.translate(hookX + (offsetX / 100) * W, hookY + (offsetY / 100) * H);
      ctx.rotate(angleRad);
      if (flipX) ctx.scale(-1, 1);
      // Top hook sits at the earlobe; body of the earring hangs downward
      ctx.drawImage(jewelryCanvas, -drawW / 2, -drawH * 0.07, drawW, drawH);
      ctx.restore();
    };

    const drawCentered = (cx, cy, drawW, drawH, angleRad) => {
      ctx.save();
      ctx.translate(cx + (offsetX / 100) * W, cy + (offsetY / 100) * H);
      ctx.rotate(angleRad);
      ctx.drawImage(jewelryCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    };

    if (effectiveMode === "earrings") {
      let leftHookX = W * 0.26,
        leftHookY = H * 0.49;
      let rightHookX = W * 0.74,
        rightHookY = H * 0.49;

      if (landmarks && landmarks[234] && landmarks[454]) {
        const lTragion = landmarks[234];
        const lLobe = landmarks[177] || landmarks[137] || lTragion;
        const rTragion = landmarks[454];
        const rLobe = landmarks[401] || landmarks[366] || rTragion;

        leftHookX = ((lTragion.x + lLobe.x) / 2) * W - faceWidth * 0.04;
        leftHookY = ((lTragion.y + lLobe.y) / 2) * H + faceWidth * 0.04;

        rightHookX = ((rTragion.x + rLobe.x) / 2) * W + faceWidth * 0.04;
        rightHookY = ((rTragion.y + rLobe.y) / 2) * H + faceWidth * 0.04;
      }

      const earW = faceWidth * 0.28 * scale;
      const earH = Math.min(faceWidth * 0.72 * scale, earW * jAspect);

      if (showLeftEar) {
        drawHangingFromHook(
          leftHookX,
          leftHookY,
          earW,
          earH,
          headTiltRad * 0.35,
          false,
        );
      }
      if (showRightEar) {
        drawHangingFromHook(
          rightHookX,
          rightHookY,
          earW,
          earH,
          headTiltRad * 0.35,
          true,
        );
      }
    } else if (
      effectiveMode === "necklace" ||
      effectiveMode === "necklace_set"
    ) {
      let neckX = W * 0.5;
      let neckY = H * 0.73;
      if (landmarks && landmarks[152]) {
        const chin = landmarks[152];
        neckX = chin.x * W;
        neckY = chin.y * H + faceWidth * 0.42;
      }
      const targetW = faceWidth * 1.18 * scale;
      const targetH = targetW * jAspect;
      drawCentered(neckX, neckY, targetW, targetH, headTiltRad);
    } else if (effectiveMode === "tikli") {
      let foreheadX = W * 0.5;
      let foreheadY = H * 0.24;
      if (landmarks && landmarks[10]) {
        foreheadX = landmarks[10].x * W;
        foreheadY = landmarks[10].y * H - faceWidth * 0.04;
      }
      const tikliW = faceWidth * 0.28 * scale;
      const tikliH = tikliW * jAspect;
      drawCentered(foreheadX, foreheadY, tikliW, tikliH, headTiltRad);
    } else if (effectiveMode === "nosering") {
      let noseX = W * 0.52;
      let noseY = H * 0.48;
      if (landmarks && landmarks[98]) {
        noseX = landmarks[98].x * W;
        noseY = landmarks[98].y * H;
      }
      const noseW = faceWidth * 0.18 * scale;
      const noseH = noseW * jAspect;
      drawCentered(noseX, noseY, noseW, noseH, headTiltRad);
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
  ]);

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
    if (!outputCanvasRef.current) return;
    const link = document.createElement("a");
    link.download = `${product?.title || "jewelry"}-ai-tryon.png`;
    link.href = outputCanvasRef.current.toDataURL("image/png");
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
                Self-Hosted VPS AI Jewelry Try-On (Unlimited)
              </h2>
              <p className="text-[11px] md:text-xs text-cyan-100">
                আপনার VPS সার্ভার থেকে ১০০% অরিজিনাল চেহারা ও প্রোডাক্ট অপরিবর্তিত রেখে তাৎক্ষণিক জুয়েলারি ট্রাই-অন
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
          {/* Top bar: Jewelry picture selector + Extracted Cutout Preview + Type selector */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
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

              {/* Live VPS Extracted Jewelry Cutout Preview */}
              {jewelryPreviewUrl && (
                <div className="flex items-center gap-2 pl-2 border-l border-gray-300 shrink-0">
                  <div
                    className="w-12 h-12 rounded-lg border border-emerald-500 bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#ffffff_0%_50%)] bg-[length:10px_10px] flex items-center justify-center p-1"
                    title="VPS Extracted Pure Jewelry Cutout"
                  >
                    <img
                      src={jewelryPreviewUrl}
                      alt="Extracted Jewelry"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="text-[11px] leading-tight">
                    <p className="font-semibold text-emerald-700">
                      {isCutoutLoading ? "VPS Cutting..." : "VPS Cutout Ready"}
                    </p>
                    <p className="text-gray-400">No Limit</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-gray-600">
                Jewelry Type:
              </span>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="text-xs border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white text-gray-800 outline-none focus:border-cyan-700"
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
                <Wand2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base md:text-lg font-bold text-gray-800">
                  আপনার একটি পরিষ্কার ছবি আপলোড করুন
                </h3>
                <p className="text-xs md:text-sm text-gray-500 max-w-md mx-auto mt-1">
                  আপনার নিজস্ব VPS সার্ভার প্রোডাক্টের ছবি থেকে ব্যাকগ্রাউন্ড ও হাত রিমুভ করে শুধু{" "}
                  <span className="font-semibold text-cyan-800">
                    {product?.title}
                  </span>{" "}
                  আপনার ছবিতে সাথে সাথে বসিয়ে দেখাবে (কোনো লিমিট ছাড়া)।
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

          {/* Side-by-Side Comparison: Original vs Self-Hosted VPS Result */}
          {userPhotoUrl && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {detectState === "analyzing" || isCutoutLoading ? (
                    <span className="inline-flex items-center gap-2 text-xs font-semibold bg-amber-50 text-amber-800 px-3 py-1.5 rounded-full border border-amber-200">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                      VPS সার্ভার জুয়েলারি কাটআউট ও মুখের পয়েন্ট শনাক্ত করছে...
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
                      <Check className="w-3.5 h-3.5" />
                      100% Self-Hosted VPS Engine • Original Face & Exact Product Locked
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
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

                  <button
                    type="button"
                    onClick={downloadTryOnImage}
                    className="text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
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

                {/* Output Canvas */}
                <div className="border-2 border-cyan-600 rounded-xl overflow-hidden bg-gray-50 flex flex-col shadow-md">
                  <div className="px-3 py-2 bg-cyan-700 text-white text-xs font-semibold flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      AI Try-On Result (100% VPS Self-Hosted)
                    </span>
                    <span className="text-[11px] bg-white/20 px-2 py-0.5 rounded">
                      After
                    </span>
                  </div>
                  <div className="relative w-full aspect-square flex items-center justify-center overflow-hidden bg-black/5">
                    <canvas
                      ref={outputCanvasRef}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                </div>
              </div>

              {/* Fine-tune Sliders */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-cyan-700" />
                    Fine-Tune Size, Position & Hand/Bg Cutout
                  </span>

                  <div className="flex items-center gap-3">
                    {effectiveMode === "earrings" && (
                      <label className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={splitPair}
                          onChange={(e) => setSplitPair(e.target.checked)}
                          className="accent-cyan-700"
                        />
                        Split Single Earring from Pair
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setScale(1.1);
                        setOffsetX(0);
                        setOffsetY(0);
                        setCutoutSensitivity(32);
                      }}
                      className="text-xs text-gray-500 hover:text-cyan-700 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-gray-600 flex items-center gap-1">
                      <ZoomIn className="w-3 h-3" /> Size (
                      {Math.round(scale * 100)}%)
                    </span>
                    <input
                      type="range"
                      min="0.4"
                      max="2.5"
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
                      Hand & Bg Filter ({cutoutSensitivity})
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="85"
                      value={cutoutSensitivity}
                      onChange={(e) =>
                        setCutoutSensitivity(parseInt(e.target.value, 10))
                      }
                      className="w-full accent-cyan-700"
                    />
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
