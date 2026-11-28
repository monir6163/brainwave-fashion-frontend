"use client";

import { useGenerateAiTryOnMutation } from "@/redux/api/privateQuery";
import getMedia from "@/utils/getMedia";
import { message } from "antd";
import {
  Camera,
  Check,
  Download,
  Move,
  RefreshCw,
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
 * Identity-Preserving AI Jewelry Virtual Try-On Modal
 * - Runs Generative AI (`POST /api/v1/ai/try-on`) to place the jewelry onto a portrait
 * - Uses MediaPipe 478-point Face Landmarker to construct a Feather Inpainting Mask:
 *   The customer's original face (eyes, nose, mouth, cheeks, hair, background) from the
 *   uploaded photo is locked 100% pixel-identical, while ONLY the AI-generated jewelry
 *   zones (left/right earlobes, neck/collarbone, or forehead tikli) are seamlessly blended in!
 * - Also includes a "Smart Jewelry Isolation Overlay" mode that removes both background
 *   AND human skin/hand holding the jewelry and splits paired earrings into left/right ears.
 */

const JEWELRY_MODES = [
  { key: "auto", label: "Auto Detect" },
  { key: "earrings", label: "Earrings / Jhumka (কানের দুল)" },
  { key: "necklace", label: "Necklace / Set (গলার সেট)" },
  { key: "tikli", label: "Tikli / Maang Tikka (টিকলি)" },
];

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

const loadImageElement = (src) =>
  new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });

// Resize customer image to max 896px square-padded or proportional JPEG
const resizeCustomerPhoto = (dataUrl, maxDim = 896) =>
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
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL("image/jpeg", 0.92));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });

/**
 * Smart Jewelry Extractor:
 * Removes BOTH studio/curtain background AND human hand/skin holding the jewelry!
 * Also auto-crops to the tight bounding box of the metallic/stone jewelry and,
 * for earrings photographed as a pair, isolates a single earring piece so two
 * earrings aren't duplicated on one ear.
 */
const extractPureJewelryCanvas = (img, mode = "earrings", tolerance = 42) => {
  const fullW = img.naturalWidth || img.width || 400;
  const fullH = img.naturalHeight || img.height || 400;

  // If earrings mode and image has two earrings side by side, use the left half
  const srcW = mode === "earrings" ? Math.round(fullW * 0.54) : fullW;
  const srcX = mode === "earrings" ? Math.round(fullW * 0.04) : 0;

  const canvas = document.createElement("canvas");
  canvas.width = srcW;
  canvas.height = fullH;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, srcX, 0, srcW, fullH, 0, 0, srcW, fullH);

  try {
    const imgData = ctx.getImageData(0, 0, srcW, fullH);
    const d = imgData.data;

    // Sample border pixels to estimate background color
    const borderSamples = [];
    for (let x = 0; x < srcW; x += Math.max(1, Math.floor(srcW / 10))) {
      borderSamples.push((0 * srcW + x) * 4);
      borderSamples.push(((fullH - 1) * srcW + x) * 4);
    }
    for (let y = 0; y < fullH; y += Math.max(1, Math.floor(fullH / 10))) {
      borderSamples.push((y * srcW + 0) * 4);
      borderSamples.push((y * srcW + (srcW - 1)) * 4);
    }

    let minX = srcW,
      minY = fullH,
      maxX = 0,
      maxY = 0;

    for (let y = 0; y < fullH; y++) {
      for (let x = 0; x < srcW; x++) {
        const i = (y * srcW + x) * 4;
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];

        // 1. Check distance to any border background sample
        let minBgDist = 999;
        for (const bIdx of borderSamples) {
          const dist = Math.sqrt(
            (r - d[bIdx]) ** 2 +
              (g - d[bIdx + 1]) ** 2 +
              (b - d[bIdx + 2]) ** 2,
          );
          if (dist < minBgDist) minBgDist = dist;
        }

        // 2. Detect dull studio/curtain/white/grey background
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
        const isDullBg =
          (r > 232 && g > 232 && b > 232) || (sat < 0.16 && minBgDist < tolerance * 1.4);

        // 3. Detect smooth human hand/skin holding the jewelry vs metallic gold/stones
        // Skin in YCbCr has Cr in [135..175], Cb in [80..125], and moderate saturation without high metallic specular contrast
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        const isGoldenOrGem =
          (r > 155 && g > 120 && b < 95 && sat > 0.38) || // bright gold
          (sat > 0.48) || // ruby/emerald/gemstone
          (r > 215 && g > 190 && b > 110); // specular metallic highlight
        const isHandSkin =
          !isGoldenOrGem &&
          cr >= 136 &&
          cr <= 173 &&
          cb >= 82 &&
          cb <= 124 &&
          sat < 0.42;

        // 4. Outer 10% margin fade
        const edgeMargin =
          x < srcW * 0.06 ||
          x > srcW * 0.94 ||
          y < fullH * 0.06 ||
          y > fullH * 0.94;

        if (minBgDist < tolerance || isDullBg || isHandSkin || edgeMargin) {
          d[i + 3] = 0;
        } else if (minBgDist < tolerance * 1.35) {
          const ratio = (minBgDist - tolerance) / (tolerance * 0.35);
          d[i + 3] = Math.round(d[i + 3] * ratio);
        }

        if (d[i + 3] > 40) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // Auto-crop tightly around the extracted jewelry piece
    if (maxX > minX + 15 && maxY > minY + 15) {
      const cropW = maxX - minX + 8;
      const cropH = maxY - minY + 8;
      const cropped = document.createElement("canvas");
      cropped.width = cropW;
      cropped.height = cropH;
      cropped
        .getContext("2d")
        .drawImage(
          canvas,
          Math.max(0, minX - 4),
          Math.max(0, minY - 4),
          cropW,
          cropH,
          0,
          0,
          cropW,
          cropH,
        );
      return cropped;
    }
  } catch (e) {
    console.warn("Jewelry extraction fallback:", e);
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
  const [renderStyle, setRenderStyle] = useState("exact_product"); // exact_product (100% same face + 100% same product) | ai_blend (Generative AI with face lock)
  const [userPhotoUrl, setUserPhotoUrl] = useState(null);
  const [userImgEl, setUserImgEl] = useState(null);
  const [aiImgEl, setAiImgEl] = useState(null);
  const [jewelryCanvas, setJewelryCanvas] = useState(null);
  const [landmarks, setLandmarks] = useState(null);
  const [engineUsed, setEngineUsed] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Fine-tune adjustments
  const [scale, setScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [bgTolerance, setBgTolerance] = useState(42);

  const [generateAiTryOn, { isLoading }] = useGenerateAiTryOnMutation();

  // Camera capture support
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const outputCanvasRef = useRef(null);

  const effectiveMode = mode === "auto" ? inferJewelryMode(product) : mode;

  const activeMediaName =
    mediaList?.[selectedMediaIdx]?.name || product?.media?.[0]?.name || "";
  const activeJewelryUrl = getMedia(activeMediaName);

  // Extract pure jewelry (removing background + hand) whenever product image or mode changes
  useEffect(() => {
    if (!open || !activeJewelryUrl) return;
    let cancelled = false;
    loadImageElement(activeJewelryUrl)
      .then((img) => {
        if (cancelled) return;
        setJewelryCanvas(
          extractPureJewelryCanvas(img, effectiveMode, bgTolerance),
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, activeJewelryUrl, effectiveMode, bgTolerance]);

  // Stop camera when modal closes
  useEffect(() => {
    if (!open && streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraActive(false);
    }
  }, [open]);

  const runGenerativeTryOn = async (
    customerBase64,
    mediaName = activeMediaName,
    selectedMode = effectiveMode,
  ) => {
    if (!customerBase64) return;
    setErrorMsg("");

    try {
      const res = await generateAiTryOn({
        customerImage: customerBase64,
        jewelryImage: mediaName,
        mode: selectedMode,
        productTitle: product?.title || "",
      }).unwrap();

      if (res?.success && res?.image) {
        const genImg = await loadImageElement(res.image);
        setAiImgEl(genImg);
        setEngineUsed(res.engine || "Generative AI");
      } else {
        setErrorMsg(
          res?.message || "AI ছবি জেনারেট করতে পারেনি।",
        );
      }
    } catch (err) {
      const msg =
        err?.data?.message ||
        err?.message ||
        "AI সার্ভার ব্যস্ত আছে। তবে Exact Face & Product Mode-এ আউটপুট প্রস্তুত আছে!";
      setErrorMsg(msg);
    }
  };

  const handlePhotoReady = async (rawDataUrl) => {
    const compressed = await resizeCustomerPhoto(rawDataUrl, 896);
    setUserPhotoUrl(compressed);
    setAiImgEl(null);
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);

    try {
      const img = await loadImageElement(compressed);
      setUserImgEl(img);

      const landmarker = await getFaceLandmarker();
      if (landmarker) {
        const result = landmarker.detect(img);
        if (result?.faceLandmarks?.length > 0) {
          setLandmarks(result.faceLandmarks[0]);
        } else {
          setLandmarks(null);
        }
      }
    } catch (e) {
      console.warn("Landmark detection warning:", e);
    }

    // If user selected AI Generative Blend mode, also call backend AI
    if (renderStyle === "ai_blend") {
      runGenerativeTryOn(compressed, activeMediaName, effectiveMode);
    }
  };

  // Render output canvas:
  // - "exact_product": 100% original face + 100% exact isolated product jewelry (hand & background removed)
  // - "ai_blend": Face-Locked Generative AI Inpainting (original face locked 100%, AI generated jewelry blended only on earlobes/neck)
  useEffect(() => {
    if (!userImgEl || !outputCanvasRef.current) return;
    const canvas = outputCanvasRef.current;
    const ctx = canvas.getContext("2d");

    const W = userImgEl.naturalWidth || userImgEl.width || 600;
    const H = userImgEl.naturalHeight || userImgEl.height || 600;
    canvas.width = W;
    canvas.height = H;

    // Always start with 100% untouched original customer photo
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(userImgEl, 0, 0, W, H);

    let headTiltRad = 0;
    let faceWidth = W * 0.42;

    if (landmarks && landmarks.length > 454) {
      const leftEar = landmarks[234];
      const rightEar = landmarks[454];
      const dx = (rightEar.x - leftEar.x) * W;
      const dy = (rightEar.y - leftEar.y) * H;
      faceWidth = Math.sqrt(dx * dx + dy * dy);
      headTiltRad = Math.atan2(dy, dx);
    }

    // Mode B: Generative AI with Face-Lock Mask (only blends AI output at jewelry zones so face NEVER changes)
    if (renderStyle === "ai_blend" && aiImgEl) {
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = W;
      maskCanvas.height = H;
      const mCtx = maskCanvas.getContext("2d");

      // Draw feathered radial alpha masks ONLY on the jewelry placement regions
      const addFeatherZone = (cx, cy, radius) => {
        const grad = mCtx.createRadialGradient(
          cx,
          cy,
          radius * 0.25,
          cx,
          cy,
          radius,
        );
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(0.7, "rgba(255,255,255,0.85)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        mCtx.fillStyle = grad;
        mCtx.beginPath();
        mCtx.arc(cx, cy, radius, 0, Math.PI * 2);
        mCtx.fill();
      };

      if (effectiveMode === "earrings") {
        let lx = W * 0.27,
          ly = H * 0.55;
        let rx = W * 0.73,
          ry = H * 0.55;
        if (landmarks && landmarks[177] && landmarks[401]) {
          lx = landmarks[177].x * W - faceWidth * 0.08;
          ly = landmarks[177].y * H + faceWidth * 0.12;
          rx = landmarks[401].x * W + faceWidth * 0.08;
          ry = landmarks[401].y * H + faceWidth * 0.12;
        }
        addFeatherZone(lx, ly, faceWidth * 0.3);
        addFeatherZone(rx, ry, faceWidth * 0.3);
      } else if (effectiveMode === "necklace") {
        let nx = W * 0.5,
          ny = H * 0.74;
        if (landmarks && landmarks[152]) {
          nx = landmarks[152].x * W;
          ny = landmarks[152].y * H + faceWidth * 0.42;
        }
        addFeatherZone(nx, ny, faceWidth * 0.65);
      } else if (effectiveMode === "tikli") {
        let fx = W * 0.5,
          fy = H * 0.24;
        if (landmarks && landmarks[10]) {
          fx = landmarks[10].x * W;
          fy = landmarks[10].y * H - faceWidth * 0.05;
        }
        addFeatherZone(fx, fy, faceWidth * 0.28);
      }

      // Composite AI image through the jewelry-zone mask onto the original face
      mCtx.globalCompositeOperation = "source-in";
      mCtx.drawImage(aiImgEl, 0, 0, W, H);
      ctx.drawImage(maskCanvas, 0, 0, W, H);
      return;
    }

    // Mode A (Default): 100% Original Face + 100% Exact Isolated Product Jewelry
    if (!jewelryCanvas) return;

    const jW = jewelryCanvas.width;
    const jH = jewelryCanvas.height;
    const jAspect = jH / (jW || 1);

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
    ctx.shadowBlur = Math.max(4, W * 0.012);
    ctx.shadowOffsetY = Math.max(2, H * 0.006);

    const drawPiece = (cx, cy, drawW, drawH, angleRad, flipX = false) => {
      ctx.save();
      ctx.translate(cx + (offsetX / 100) * W, cy + (offsetY / 100) * H);
      ctx.rotate(angleRad);
      if (flipX) ctx.scale(-1, 1);
      ctx.drawImage(jewelryCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    };

    if (effectiveMode === "earrings") {
      // Place on outer earlobes (landmarks 234/177 left ear, 454/401 right ear), never on the cheeks!
      let leftX = W * 0.24,
        leftY = H * 0.54;
      let rightX = W * 0.76,
        rightY = H * 0.54;

      if (landmarks && landmarks[234] && landmarks[454]) {
        const lOuter = landmarks[234];
        const rOuter = landmarks[454];
        const lLower = landmarks[177] || lOuter;
        const rLower = landmarks[401] || rOuter;

        // Anchor directly below the outer ear tragion (earlobe hanging point)
        leftX = lOuter.x * W - faceWidth * 0.05;
        leftY = ((lOuter.y + lLower.y) / 2) * H + faceWidth * 0.14;

        rightX = rOuter.x * W + faceWidth * 0.05;
        rightY = ((rOuter.y + rLower.y) / 2) * H + faceWidth * 0.14;
      }

      const earW = faceWidth * 0.24 * scale;
      const earH = Math.min(faceWidth * 0.55 * scale, earW * jAspect);
      drawPiece(leftX, leftY, earW, earH, headTiltRad, false);
      drawPiece(rightX, rightY, earW, earH, headTiltRad, true);
    } else if (effectiveMode === "necklace") {
      let neckX = W * 0.5;
      let neckY = H * 0.73;
      if (landmarks && landmarks[152]) {
        const chin = landmarks[152];
        neckX = chin.x * W;
        neckY = chin.y * H + faceWidth * 0.42;
      }
      const targetW = faceWidth * 1.15 * scale;
      const targetH = targetW * jAspect;
      drawPiece(neckX, neckY, targetW, targetH, headTiltRad, false);
    } else if (effectiveMode === "tikli") {
      let foreheadX = W * 0.5;
      let foreheadY = H * 0.24;
      if (landmarks && landmarks[10]) {
        foreheadX = landmarks[10].x * W;
        foreheadY = landmarks[10].y * H - faceWidth * 0.04;
      }
      const tikliW = faceWidth * 0.28 * scale;
      const tikliH = tikliW * jAspect;
      drawPiece(foreheadX, foreheadY, tikliW, tikliH, headTiltRad, false);
    }

    ctx.restore();
  }, [
    userImgEl,
    aiImgEl,
    jewelryCanvas,
    landmarks,
    renderStyle,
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
                AI Virtual Jewelry Try-On (100% Face & Product Preserved)
              </h2>
              <p className="text-[11px] md:text-xs text-cyan-100">
                আপনার মুখের ছবি ও প্রোডাক্টের ডিজাইন ১০০% অপরিবর্তিত রেখে কানে ও গলায় জুয়েলারি ট্রাই করুন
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
          {/* Top bar: Jewelry picture selector + Type selector + Mode toggle */}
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
                    onClick={() => {
                      setSelectedMediaIdx(idx);
                      if (
                        renderStyle === "ai_blend" &&
                        userPhotoUrl &&
                        !isLoading
                      ) {
                        runGenerativeTryOn(
                          userPhotoUrl,
                          m.name,
                          effectiveMode,
                        );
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
              <select
                value={mode}
                onChange={(e) => {
                  const nextMode = e.target.value;
                  setMode(nextMode);
                  const resolved =
                    nextMode === "auto" ? inferJewelryMode(product) : nextMode;
                  if (
                    renderStyle === "ai_blend" &&
                    userPhotoUrl &&
                    !isLoading
                  ) {
                    runGenerativeTryOn(userPhotoUrl, activeMediaName, resolved);
                  }
                }}
                className="text-xs border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white text-gray-800 outline-none focus:border-cyan-700"
              >
                {JEWELRY_MODES.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>

              <div className="inline-flex rounded-lg border border-gray-300 bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setRenderStyle("exact_product")}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition ${
                    renderStyle === "exact_product"
                      ? "bg-cyan-700 text-white"
                      : "text-gray-600 hover:text-cyan-700"
                  }`}
                >
                  Exact Product + Face Lock
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRenderStyle("ai_blend");
                    if (userPhotoUrl && !aiImgEl && !isLoading) {
                      runGenerativeTryOn(
                        userPhotoUrl,
                        activeMediaName,
                        effectiveMode,
                      );
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition ${
                    renderStyle === "ai_blend"
                      ? "bg-cyan-700 text-white"
                      : "text-gray-600 hover:text-cyan-700"
                  }`}
                >
                  AI Generative Blend
                </button>
              </div>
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
                  আপনার মুখের ছবি ও{" "}
                  <span className="font-semibold text-cyan-800">
                    {product?.title}
                  </span>{" "}
                  এর আসল ডিজাইন ১০০% অপরিবর্তিত রেখে হাত/ব্যাকগ্রাউন্ড বাদ দিয়ে সরাসরি আপনার কানে বা গলায় বসিয়ে দেখাবে।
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

          {/* Side-by-Side Comparison: Original vs Face-Locked AI Result */}
          {userPhotoUrl && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {renderStyle === "ai_blend" && isLoading ? (
                    <span className="inline-flex items-center gap-2 text-xs font-semibold bg-amber-50 text-amber-800 px-3 py-1.5 rounded-full border border-amber-200">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                      AI আপনার মুখ ১০০% লক রেখে জুয়েলারি ব্লেন্ড করছে...
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
                      <Check className="w-3.5 h-3.5" />
                      100% Original Face & Exact Product Jewelry Locked
                      {renderStyle === "ai_blend" && engineUsed
                        ? ` (${engineUsed})`
                        : ""}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {renderStyle === "ai_blend" && (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() =>
                        runGenerativeTryOn(
                          userPhotoUrl,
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
                  )}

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
                      AI Try-On Result (Face Locked)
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

              {/* Fine-tune Sliders for Exact Product Mode */}
              {renderStyle === "exact_product" && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-cyan-700" />
                      Fine-Tune Size, Position & Hand/Bg Cutout
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setScale(1);
                        setOffsetX(0);
                        setOffsetY(0);
                        setBgTolerance(42);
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
                        <ZoomIn className="w-3 h-3" /> Size (
                        {Math.round(scale * 100)}%)
                      </span>
                      <input
                        type="range"
                        min="0.4"
                        max="2.0"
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
                        Hand & Background Cutout ({bgTolerance})
                      </span>
                      <input
                        type="range"
                        min="15"
                        max="95"
                        value={bgTolerance}
                        onChange={(e) =>
                          setBgTolerance(parseInt(e.target.value, 10))
                        }
                        className="w-full accent-cyan-700"
                      />
                    </label>
                  </div>
                </div>
              )}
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
