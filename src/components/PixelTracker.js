"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureUtmFromUrl } from "@/utils/utm";

const PixelTracker = () => {
  const pathname = usePathname();

  useEffect(() => {
    captureUtmFromUrl();
    const loadPixel = async () => {
      if (typeof window !== "undefined") {
        const ReactPixel = (await import("react-facebook-pixel")).default;
        const pixelId = "1414969566352183";
        if (!window._fbPixelInitialized) {
          ReactPixel.init(pixelId);
          window._fbPixelInitialized = true;
        }
        ReactPixel.pageView();
      }
    };

    loadPixel();
  }, []);

  useEffect(() => {
    captureUtmFromUrl();
    const trackPageView = async () => {
      if (typeof window !== "undefined") {
        const ReactPixel = (await import("react-facebook-pixel")).default;
        ReactPixel.pageView();
      }
    };

    trackPageView();
  }, [pathname]);

  return null;
};

export default PixelTracker;
