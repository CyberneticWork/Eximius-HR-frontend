import { useEffect, useState } from "react";
import { googleDriveLogoUrl, trimLogoWhitespace } from "../utils/googleDriveLogo";
import { mediaUrl, remapLegacyMediaHost } from "../utils/mediaUrl";

function resolveLogoSrc(src) {
  const raw = String(src || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw) || raw.startsWith("blob:") || raw.startsWith("data:")) {
    return remapLegacyMediaHost(googleDriveLogoUrl(raw) || raw);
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
