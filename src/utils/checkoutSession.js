// A stable per-attempt id used to de-duplicate abandoned-checkout captures.
// One id lives in localStorage until the customer completes an order, so every
// field blur updates the SAME backend row instead of creating a new one.

const CHECKOUT_SID_KEY = "bw_checkout_sid";

export const getCheckoutSessionId = () => {
  if (typeof window === "undefined") return "";
  let sid = localStorage.getItem(CHECKOUT_SID_KEY);
  if (!sid) {
    sid =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `sid-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(CHECKOUT_SID_KEY, sid);
  }
  return sid;
};

// Called after a successful order so the next checkout starts a fresh record.
export const clearCheckoutSessionId = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(CHECKOUT_SID_KEY);
};
