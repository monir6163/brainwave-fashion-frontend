// MediaPipe Face Landmarker helper for 100% original Face-Lock
// Runs in browser WASM only (never during SSR)

const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
  400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21,
  54, 103, 67, 109,
];

let landmarkerPromise = null;

async function getLandmarker() {
  if (landmarkerPromise) return landmarkerPromise;

  landmarkerPromise = (async () => {
    const { FaceLandmarker, FilesetResolver } = await import(
      "@mediapipe/tasks-vision"
    );
    const fileset = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm",
    );
    return FaceLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
      },
      runningMode: "IMAGE",
      numFaces: 1,
    });
  })().catch((err) => {
    landmarkerPromise = null;
    throw err;
  });

  return landmarkerPromise;
}

/**
 * Extracts normalized (0..1) face oval polygon from a dataUrl image,
 * shrunk slightly inward (4%) so earrings/jhumkas are never clipped.
 */
export async function extractFacePolygonFromDataUrl(dataUrl, shrinkFactor = 0.04) {
  if (typeof window === "undefined" || !dataUrl) return null;

  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = dataUrl;
    });

    const lm = await getLandmarker();
    const res = lm.detect(img);
    if (!res?.faceLandmarks?.length) return null;

    const pts = res.faceLandmarks[0];
    const rawPoly = FACE_OVAL.map((i) => ({
      x: Number(pts[i]?.x || 0),
      y: Number(pts[i]?.y || 0),
    }));

    // Compute centroid and shrink inward by shrinkFactor (3-5%)
    const cx = rawPoly.reduce((s, p) => s + p.x, 0) / rawPoly.length;
    const cy = rawPoly.reduce((s, p) => s + p.y, 0) / rawPoly.length;

    return rawPoly.map((p) => ({
      x: Math.min(1, Math.max(0, Number((cx + (p.x - cx) * (1 - shrinkFactor)).toFixed(5)))),
      y: Math.min(1, Math.max(0, Number((cy + (p.y - cy) * (1 - shrinkFactor)).toFixed(5)))),
    }));
  } catch (err) {
    console.warn("MediaPipe face polygon detection skipped:", err?.message || err);
    return null;
  }
}
