import config from "../config";

/** Origin for static /storage files (never include /index.php). */
export function mediaOrigin() {
  const raw = String(
    config?.apiBaseUrl || import.meta.env.VITE_API_BASE_URL || ""
  ).trim();
  if (!raw) {
    if (typeof window !== "undefined" && window.location?.origin) {
      return window.location.origin.replace(/\/$/, "");
    }
    return "";
  }
  return raw
    .replace(/\/$/, "")
    .replace(/\/index\.php$/i, "");
}

/** Remap legacy Hilburn API hosts after the apihilburn.insourceit.cc move. */
export function remapLegacyMediaHost(url) {
  const value = String(url || "");
  if (!value) return value;
  try {
    return value
      .replace(
        /https?:\/\/(api)?hilburn\.cyberneticde\.site/gi,
        "https://apihilburn.insourceit.cc"
      )
      .replace(
        /https?:\/\/apihilburn\.insourceit\.cc\/index\.php(?=\/storage\/)/gi,
        "https://apihilburn.insourceit.cc"
      );
  } catch {
    return value;
  }
}

/**
 * Resolve profile photos / local storage paths for <img src>.
 * Absolute http(s)/blob/data URLs pass through (with legacy host remap).
 * Relative paths become {apiOrigin}/storage/{path} — never .../index.php/storage/...
 */
export function mediaUrl(path) {
  if (!path) return "";
  const value = String(path).trim();
  if (!value) return "";

  if (
    /^https?:\/\//i.test(value) ||
    value.startsWith("blob:") ||
    value.startsWith("data:")
  ) {
    return remapLegacyMediaHost(value);
  }

  const origin = mediaOrigin();
  const cleaned = value.replace(/^\/+/, "");
  if (cleaned.startsWith("storage/")) {
    return origin ? `${origin}/${cleaned}` : `/${cleaned}`;
  }
  return origin ? `${origin}/storage/${cleaned}` : `/storage/${cleaned}`;
}
