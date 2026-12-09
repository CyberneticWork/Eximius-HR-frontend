import React, { useCallback, useEffect, useState } from "react";
import { Edit2, GitBranch, Plus, Search, Trash2 } from "lucide-react";
import Swal from "sweetalert2";
import {
  createBranch,
  deleteBranch,
  fetchBranches,
  fetchCompanies,
  updateBranch,
} from "../../services/ApiDataService";
import { useAuth } from "../../contexts/AuthContext";
import { scopeOrgRecords } from "../../utils/tenantCompanies";

const emptyForm = { company_id: "", name: "", code: "", is_active: true };
const inputClass =
  "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent";

const errorMessage = (err, fallback) =>
  err?.response?.data?.message || err?.message || fallback;

export default function BranchMaster() {
  const { hasPermission } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const canAdd = hasPermission("branchMaster", "add");
  const canEdit = hasPermission("branchMaster", "edit");
  const canDelete = hasPermission("branchMaster", "delete");
  const modalOpen = showAdd || !!editing;

  const load = useCallback(async () => {
    setLoading(true);
    const [companyRows, branchRows] = await Promise.all([fetchCompanies(), fetchBranches()]);
    setCompanies(scopeOrgRecords(companyRows || []));
    setBranches(Array.isArray(branchRows) ? branchRows : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (showAdd) {
      setForm({
        ...emptyForm,
        company_id: companies.length === 1 ? String(companies[0].id) : "",
      });
    }
  }, [showAdd, companies]);

  const closeModal = () => {
    setShowAdd(false);
    setEditing(null);
    setForm(emptyForm);
  };

  const startEdit = (branch) => {
    setEditing(branch);
    setForm({
      company_id: String(branch.company_id),
      name: branch.name || "",
      code: branch.code || "",
      is_active: branch.is_active !== false,
    });
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.company_id || !form.name.trim()) {
      Swal.fire({ icon: "error", title: "Missing details", text: "Choose a company and enter a branch name." });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim() || null,
        is_active: !!form.is_active,
      };
      if (editing) {
        await updateBranch(editing.id, payload);
      } else {
        await createBranch({ ...payload, company_id: Number(form.company_id) });
      }
      closeModal();
      await load();
      Swal.fire({
        icon: "success",
        title: editing ? "Branch updated" : "Branch added",
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({ icon: "error", title: "Could not save branch", text: errorMessage(err, "Please try again.") });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (branch) => {
    const confirm = await Swal.fire({
      icon: "warning",
      title: `Delete ${branch.name}?`,
      text: "Employees must be moved to another branch first.",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#dc2626",
    });
    if (!confirm.isConfirmed) return;
    try {
      await deleteBranch(branch.id);
      await load();
    } catch (err) {
      Swal.fire({ icon: "error", title: "Could not delete branch", text: errorMessage(err, "Please try again.") });
    }
  };

  const companyIds = new Set(companies.map((c) => String(c.id)));
  const term = search.toLowerCase().trim();
  const visible = branches
    .filter((b) => companyIds.has(String(b.company_id)))
    .filter(
      (b) =>
        !term ||
        [b.name, b.code, b.company_name].some((v) => String(v || "").toLowerCase().includes(term))
    );

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Branch Master</h1>
          <p className="text-sm text-gray-500">Organizational branches under each company (not bank branches).</p>
        </div>
        {canAdd && (
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" /> Add Branch
          </button>
        )}
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search branch, code or company"
          className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-6 py-3">Branch</th>
              <th className="px-6 py-3">Code</th>
              <th className="px-6 py-3">Company</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Employees</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                  Loading branches…
                </td>
              </tr>
            )}
            {!loading && visible.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                  No branches yet. Use Add Branch to create one under a company.
                </td>
              </tr>
            )}
            {!loading &&
              visible.map((branch) => (
                <tr key={branch.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 font-medium text-gray-900">
                    <span className="inline-flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-teal-600" />
                      {branch.name}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-gray-700 font-mono text-xs">{branch.code || "—"}</td>
                  <td className="px-6 py-3 text-gray-700">{branch.company_name}</td>
                  <td className="px-6 py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-xs ${
                        branch.is_active === false
                          ? "bg-red-50 text-red-700"
                          : "bg-green-50 text-green-700"
                      }`}
                    >
                      {branch.is_active === false ? "Inactive" : "Active"}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-gray-700">{branch.employee_count ?? 0}</td>
                  <td className="px-6 py-3 text-right">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => startEdit(branch)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Edit branch"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => remove(branch)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Delete branch"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center z-50">
          <form onSubmit={save} className="bg-white rounded-xl p-6 w-full max-w-md mx-4 space-y-4">
            <h3 className="text-lg font-semibold">{editing ? "Edit Branch" : "Add Branch"}</h3>
            {!editing && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
                <select
                  className={inputClass}
                  value={form.company_id}
                  onChange={(e) => setForm({ ...form, company_id: e.target.value })}
                  required
                >
                  <option value="">Select company</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Branch name *</label>
              <input
                className={inputClass}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Branch code</label>
              <input
                className={inputClass}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                maxLength={50}
                placeholder="Optional short code"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={!!form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              Active
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={closeModal} className="px-3 py-2 rounded-lg border text-sm">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
