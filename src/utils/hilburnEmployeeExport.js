import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import XLSX from "./xlsx-compat";

const escapeCsv = (val) => {
  const s = String(val ?? "");
  return s.includes(",") || s.includes('"') || s.includes("\n")
    ? `"${s.replace(/"/g, '""')}"`
    : s;
};

const today = () => new Date().toISOString().slice(0, 10);

const monthLabel = (key) => {
  const [y, m] = String(key).split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  return Number.isNaN(d.getTime())
    ? key
    : d.toLocaleString("en", { month: "short", year: "numeric" });
};

const money = (n) => Number(n || 0).toFixed(2);

/** Column definitions + row objects for the two tabular Hilburn presets. */
export function buildPresetTable(preset, payload) {
  const rows = Array.isArray(payload?.rows) ? payload.rows : [];

  if (preset === "attendance_sheet") {
    return {
      title: "Attendance Sheet",
      head: ["No.", "EPF", "Name", "Designation"],
      body: rows.map((r, i) => [i + 1, r.epf || "", r.name || "", r.designation || ""]),
    };
  }

  const months = Array.isArray(payload?.months) ? payload.months : [];
  return {
    title: "Payroll Snapshot",
    head: [
      "No.",
      "EPF",
      "Name",
      "Designation",
      "Bank Name",
      "Bank Code",
      "Branch Name",
      "Branch Code",
      "Account No",
      "Basic Salary",
      ...months.map((m) => `Allowances ${monthLabel(m)}`),
      "Allowances (Last 6 Months)",
    ],
    body: rows.map((r, i) => [
      i + 1,
      r.epf || "",
      r.name || "",
      r.designation || "",
      r.bank_name || "",
      r.bank_code || "",
      r.branch_name || "",
      r.branch_code || "",
      r.account_no || "",
      money(r.basic_salary),
      ...months.map((m) => money(r.allowances_last_6_months_by_month?.[m])),
      money(r.allowances_last_6_months_total),
    ]),
  };
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Export a tabular preset in csv | xlsx | pdf. */
export async function exportPresetTable(format, preset, payload) {
  const { title, head, body } = buildPresetTable(preset, payload);
  const base = `hilburn_${preset}_${today()}`;

  if (format === "csv") {
    const lines = [head, ...body].map((r) => r.map(escapeCsv).join(","));
    download(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" }), `${base}.csv`);
    return;
  }

  if (format === "pdf") {
    const doc = new jsPDF({ orientation: head.length > 6 ? "landscape" : "portrait", unit: "mm", format: "a4" });
    doc.setFontSize(14);
    doc.text(`${title} — ${today()}`, 14, 14);
    autoTable(doc, {
      startY: 20,
      head: [head],
      body: body.map((r) => r.map((c) => String(c))),
      theme: "striped",
      headStyles: { fillColor: [30, 64, 175], fontSize: 8 },
      styles: { fontSize: 7, cellPadding: 1.5 },
    });
    doc.save(`${base}.pdf`);
    return;
  }

  const records = body.map((r) => {
    const o = {};
    head.forEach((h, idx) => {
      o[h] = r[idx];
    });
    return o;
  });
  const ws = XLSX.utils.json_to_sheet(records);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, title);
  await XLSX.writeFile(wb, `${base}.xlsx`);
}

/** XLSX version of the full company dump (roster + allowances/deductions/bonuses). */
export async function exportFullDumpXlsx(report) {
  const employees = report?.employees || [];
  const roster = employees.map((emp, i) => {
    const pt = emp.payroll_totals || {};
    return {
      "No.": i + 1,
      "Emp No": emp.employee_no || "",
      EPF: emp.personal?.epf_no || "",
      Name: emp.personal?.full_name || "",
      NIC: emp.personal?.nic || "",
      Company: emp.organization?.company || "",
      Department: emp.organization?.department || "",
      Designation: emp.organization?.designation || "",
      "Date of Joining": emp.organization?.date_of_joining || "",
      "Basic Salary": pt.basic_salary ?? 0,
      "Monthly Bonus": pt.monthly_bonus ?? 0,
      Allowances: pt.total_allowances ?? 0,
      Deductions: pt.total_deductions ?? 0,
      Bonuses: pt.total_bonuses ?? 0,
      "Active Loans": pt.active_loan_count ?? 0,
      Status: emp.status || "",
    };
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(roster), "Employees");
  await XLSX.writeFile(wb, `hilburn_full_dump_${today()}.xlsx`);
}
