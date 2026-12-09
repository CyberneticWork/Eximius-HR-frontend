import { useEffect, useState } from "react";
import { googleDriveLogoUrl, trimLogoWhitespace } from "../utils/googleDriveLogo";
import { firebaseProxyUrl, mediaUrl, remapLegacyMediaHost } from "../utils/mediaUrl";

function resolveLogoSrc(src) {
  const raw = String(src || "").trim();
  if (!raw) return "";
  if (raw.startsWith("blob:") || raw.startsWith("data:")) return raw;
  if (/^https?:\/\//i.test(raw)) {
    const remapped = remapLegacyMediaHost(googleDriveLogoUrl(raw) || raw);
    // Company branding may already be an API company-logo proxy URL.
    if (/\/company-logo\/|firebase-media/i.test(remapped)) return remapped;
    if (/firebasestorage\.googleapis\.com|storage\.googleapis\.com/i.test(remapped)) {
      return firebaseProxyUrl(remapped);
    }
    return remapped;
  }
  return mediaUrl(raw);
}

export default function BrandLogo({ src, alt = "", className = "", imgClassName = "" }) {
  const [url, setUrl] = useState(() => resolveLogoSrc(src));

  useEffect(() => {
    let cancelled = false;
    const next = resolveLogoSrc(src);
    setUrl(next);
    if (!next) return undefined;
    // Skip canvas trim for proxied / Firebase URLs (cross-origin canvas often fails).
    if (/firebase-media|company-logo|firebasestorage\.googleapis\.com/i.test(next)) {
      return undefined;
    }
    trimLogoWhitespace(next).then((trimmed) => {
      if (!cancelled && trimmed) setUrl(trimmed);
    });
    return () => {
      cancelled = true;
    };
  }, [src]);

  if (!url) return null;

  return (
    <div className={`inline-flex items-center overflow-hidden bg-transparent ${className}`}>
      <img
        src={url}
        alt={alt}
        referrerPolicy="no-referrer"
        className={
          imgClassName ||
          "block h-full w-auto max-w-full object-contain object-left drop-shadow-[0_1px_10px_rgba(255,255,255,0.28)]"
        }
      />
    </div>
  );
}
