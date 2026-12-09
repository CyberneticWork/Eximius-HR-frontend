/** Detect salary-advance style deduction names/codes for Basic vs Bonus UI. */
export function looksLikeSalaryAdvance(...parts) {
  const n = parts.map((p) => String(p || "").toLowerCase()).join(" ").trim();
  if (!n) return false;
  const compact = n.replace(/[\s_-]+/g, "");
  if (["advance", "salaryadvance", "advancesalary"].includes(compact)) return true;
  if (compact.includes("salaryadvance") || compact.includes("advancesalary")) return true;
  return /\badvance\b/.test(n);
}
