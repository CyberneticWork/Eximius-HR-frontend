import config from "../config";

/** True on the Hilburn frontend / API host (dedicated Hilburn deployment). */
export function isHilburnTenantHost() {
  try {
    // Build-time flag for the Hilburn-only frontend package.
    const flag = String(import.meta.env.VITE_HILBURN_HR || "").toLowerCase();
    if (flag === "1" || flag === "true" || flag === "yes") return true;

    const host = String(
      typeof window !== "undefined" ? window.location.hostname || "" : ""
    ).toLowerCase();
    const api = String(
      config?.apiBaseUrl || import.meta.env.VITE_API_BASE_URL || ""
    ).toLowerCase();
    return (
      host.includes("hilburn") ||
      api.includes("apihilburn") ||
      api.includes("hilburn")
    );
  } catch {
    return false;
  }
}

/** Company process_config.hilburn_hr pack flag. */
export function companyHasHilburnPack(company) {
  return !!(
    company?.process_config?.hilburn_hr?.enabled ||
    company?.process_config?.hilburn_hr === true
  );
}

/**
 * Hilburn Sports-Fund-off / allowance-on mode.
 * Pack on the company, auth company_features, or Hilburn tenant host/API.
 */
export function usesHilburnHrMode({ company = null, user = null } = {}) {
  if (isHilburnTenantHost()) return true;
  if (companyHasHilburnPack(company)) return true;
  if (user?.company_features?.hilburn_hr) return true;
  if (user?.is_super_admin && companyHasHilburnPack(company)) return true;
  return false;
}
