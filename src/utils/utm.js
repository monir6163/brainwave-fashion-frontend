const UTM_STORAGE_KEY = "bw_utm_attribution";

const TRACKED_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "utm_id",
  "fbclid",
  "campaign_id",
  "adset_id",
  "ad_id",
  "ad_name",
  "adset_name",
  "campaign_name",
  "placement",
  "site_source_name",
];

/**
 * Capture UTM / Facebook Ads parameters from the current browser URL and
 * store them in localStorage so they remain available when the customer
 * checks out later.
 */
export const captureUtmFromUrl = () => {
  if (typeof window === "undefined") return;
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const incoming = {};

    TRACKED_PARAMS.forEach((key) => {
      const val = searchParams.get(key);
      if (val && val.trim() !== "") {
        incoming[key] = val.trim();
      }
    });

    // If URL has fbclid but no utm_source, default utm_source to "facebook"
    if (incoming.fbclid && !incoming.utm_source) {
      incoming.utm_source = "facebook";
      if (!incoming.utm_medium) incoming.utm_medium = "paid_social";
    }

    const hasIncoming = Object.keys(incoming).length > 0;
    const rawExisting = window.localStorage.getItem(UTM_STORAGE_KEY);
    let existing = {};
    if (rawExisting) {
      try {
        existing = JSON.parse(rawExisting) || {};
      } catch {
        existing = {};
      }
    }

    if (hasIncoming) {
      const merged = {
        ...existing,
        ...incoming,
        landing_page: window.location.pathname + window.location.search,
        referrer: document.referrer || existing.referrer || "",
        captured_at: new Date().toISOString(),
      };
      window.localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(merged));
      return merged;
    }

    // Even if there are no URL params on this visit, capture initial referrer
    // (e.g. l.facebook.com / instagram.com) if nothing is stored yet.
    if (
      Object.keys(existing).length === 0 &&
      document.referrer &&
      !document.referrer.includes(window.location.hostname)
    ) {
      const ref = document.referrer;
      const refLower = ref.toLowerCase();
      const autoSource =
        refLower.includes("facebook.com") || refLower.includes("fb.com")
          ? "facebook"
          : refLower.includes("instagram.com")
            ? "instagram"
            : "";
      const initial = {
        ...(autoSource ? { utm_source: autoSource, utm_medium: "referral" } : {}),
        landing_page: window.location.pathname + window.location.search,
        referrer: ref,
        captured_at: new Date().toISOString(),
      };
      window.localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    return existing;
  } catch (err) {
    console.error("Failed to capture UTM params:", err);
    return {};
  }
};

/**
 * Retrieve stored UTM / FB Ads attribution object for attaching to orders
 * and abandoned checkouts.
 */
export const getStoredUtm = () => {
  if (typeof window === "undefined") return {};
  try {
    // Also check current URL in case user landed directly on checkout
    captureUtmFromUrl();
    const raw = window.localStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};
