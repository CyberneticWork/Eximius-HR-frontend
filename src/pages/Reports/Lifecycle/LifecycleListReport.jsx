import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import Swal from "sweetalert2";
import { Download, Search } from "lucide-react";
import { fetchCompanies } from "@services/ApiDataService";
import DatePickerInput from "@components/DatePickerInput";
import {
  getBirthdayReport,
  getRecruitmentReport,
  getResignationReport,
} from "@services/Reports/LifecycleReportService";

const MODES = {
  recruitment: {
    title: "New Recruitment Report",
    fetch: getRecruitmentReport,
    columns: [
      { key: "epf", label: "EPF" },
      { key: "emp_no", label: "Emp No" },
      { key: "name", label: "Name" },
      { key: "company_code", label: "Company CODE" },
      { key: "company", label: "Company" },
      { key: "branch", label: "Branch" },
      { key: "department", label: "Department" },
      { key: "designation", label: "Designation" },
      { key: "date_of_joining", label: "Date of Joining" },
    ],
  },
  resignation: {
    title: "Resignation List Report",
    fetch: getResignationReport,
    columns: [
      { key: "epf", label: "EPF" },
      { key: "emp_no", label: "Emp No" },
      { key: "name", label: "Name" },
      { key: "company_code", label: "Company CODE" },
      { key: "company", label: "Company" },
      { key: "department", label: "Department" },
      { key: "designation", label: "Designation" },
      { key: "date_of_joining", label: "Date of Joining" },
      { key: "resignation_request_date", label: "Resignation Request Date" },
      { key: "last_working_day", label: "Last Working Day" },
      { key: "date_of_resigning", label: "Date of Resigning" },
      { key: "resignation_status", label: "Status" },
      { key: "resigned_reason", label: "Reason" },
    ],
  },
  birthday: {
    title: "Birthday List Report",
    fetch: getBirthdayReport,
    columns: [
      { key: "epf", label: "EPF" },
      { key: "emp_no", label: "Emp No" },
      { key: "name", label: "Name" },
      { key: "company_code", label: "Company CODE" },
      { key: "company", label: "Company" },
      { key: "department", label: "Department" },
      { key: "designation", label: "Designation" },
      { key: "dob", label: "Date of Birth" },
      { key: "birthday_day", label: "Day" },
    ],
  },
};

const LifecycleListReport = ({ mode = "recruitment" }) => {
  const config = MODES[mode] || MODES.recruitment;
  const now = new Date();
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [dayFrom, setDayFrom] = useState("");
  const [dayTo, setDayTo] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchCompanies()
      .then((list) => setCompanies(Array.isArray(list) ? list : []))
      .catch(() => setCompanies([]));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.epf, r.emp_no, r.name, r.company, r.department, r.designation]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [rows, search]);

  const load = async () => {
    setLoading(true);
    try {
      const params = {
        company_id: companyId || undefined,
      };
      if (mode === "birthday") {
        params.month = month;
        if (dayFrom) params.day_from = dayFrom;
        if (dayTo) params.day_to = dayTo;
      } else {
        if (from) params.from = from;
        if (to) params.to = to;
      }
      const res = await config.fetch(params);
      setRows(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || err.message || "Could not load report",
      });
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportExcel = () => {
    if (!filtered.length) {
      Swal.fire({ icon: "info", title: "No Data", text: "Generate the report first." });
      return;
    }
    const exportData = filtered.map((r, idx) => {
      const row = { "No.": idx + 1 };
      config.columns.forEach((c) => {
        row[c.label] = r[c.key] ?? "";
      });
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, config.title.slice(0, 31));
    const stamp =
      mode === "birthday"
        ? `month_${String(month).padStart(2, "0")}`
        : `${from || "start"}_${to || "end"}`;
    XLSX.writeFile(wb, `${mode}_report_${stamp}.xlsx`);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="bg-white rounded-xl shadow border border-slate-200 p-5">
          <h1 className="text-2xl font-bold text-slate-800 mb-4">{config.title}</h1>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Company</label>
              <select
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              >
                <option value="">All Companies</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company_label || c.display_name || c.name}
                  </option>
                ))}
              </select>
            </div>
            {mode === "birthday" ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Month</label>
                  <select
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  >
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i + 1} value={String(i + 1)}>
                        {new Date(2000, i, 1).toLocaleString("en", { month: "long" })}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Day From</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={dayFrom}
                    onChange={(e) => setDayFrom(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Day To</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={dayTo}
                    onChange={(e) => setDayTo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">From</label>
                  <DatePickerInput
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">To</label>
                  <DatePickerInput
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
              </>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? "Loading…" : "Generate"}
            </button>
            <button
              type="button"
              onClick={exportExcel}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-md text-sm hover:bg-emerald-700"
            >
              <Download size={16} /> Export Excel
            </button>
            <div className="relative ml-auto min-w-[220px]">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter results…"
                className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">No.</th>
                  {config.columns.map((c) => (
                    <th key={c.key} className="px-4 py-3 text-left text-xs font-semibold text-slate-600">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={config.columns.length + 1}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      {loading ? "Loading…" : "No records. Adjust filters and generate."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((r, idx) => (
                    <tr key={`${r.id}-${idx}`} className="border-t border-slate-100">
                      <td className="px-4 py-2">{idx + 1}</td>
                      {config.columns.map((c) => (
                        <td key={c.key} className="px-4 py-2 whitespace-nowrap">
                          {r[c.key] ?? "—"}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LifecycleListReport;
