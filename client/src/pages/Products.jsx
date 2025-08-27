import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import Axios from "../api/AxiosInstance";

/**
 * Products Page (Admin)
 * - Toolbar: Search, Category filter, Per-page, Add Category, Add Product
 * - Table: Sortable, zebra rows, sticky header
 * - Modals:
 *    - Create/Edit Product
 *    - Create Category
 *    - Adjust Stock (Add/Subtract with reason)
 * - Client-side pagination
 */

export default function Products() {
  // ---------- state ----------
  const emptyProduct = { name: "", sku: "", category: "", unit: "pcs", cost_price: "", sale_price: "", is_active: true };
  const [list, setList] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  // toolbar state
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [perPage, setPerPage] = useState(10);

  // sort
  const [sort, setSort] = useState({ key: "id", dir: "desc" }); // asc | desc

  // product modal
  const [productOpen, setProductOpen] = useState(false);
  const [form, setForm] = useState(emptyProduct);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // category modal
  const [catOpen, setCatOpen] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [savingCat, setSavingCat] = useState(false);

  // adjust stock modal
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState(null); // product object
  const [adjustMode, setAdjustMode] = useState("add"); // 'add' | 'subtract'
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [savingAdj, setSavingAdj] = useState(false);

  // pagination
  const [page, setPage] = useState(1);

  // ---------- data load ----------
  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const [p, c] = await Promise.all([Axios.get("products/"), Axios.get("categories/")]);
      setList(p.data || []);
      setCategories(c.data || []);
    } catch (e) {
      console.error(e);
      setErr("Failed to load products");
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // ---------- filtering + sorting ----------
  const filtered = useMemo(() => {
    let data = [...list];
    if (query.trim()) {
      const q = query.toLowerCase();
      data = data.filter(
        (x) =>
          `${x.name}`.toLowerCase().includes(q) ||
          `${x.sku}`.toLowerCase().includes(q) ||
          `${x.category_name || ""}`.toLowerCase().includes(q)
      );
    }
    if (catFilter) {
      data = data.filter((x) => String(x.category || "") === String(catFilter));
    }
    // sort
    const { key, dir } = sort;
    data.sort((a, b) => {
      let va = a[key];
      let vb = b[key];
      const numericKeys = new Set(["id", "cost_price", "sale_price", "stock_on_hand"]);
      if (numericKeys.has(key)) {
        va = Number(va || 0);
        vb = Number(vb || 0);
      } else {
        va = (va ?? "").toString().toLowerCase();
        vb = (vb ?? "").toString().toLowerCase();
      }
      if (va < vb) return dir === "asc" ? -1 : 1;
      if (va > vb) return dir === "asc" ? 1 : -1;
      return 0;
    });
    return data;
  }, [list, query, catFilter, sort]);

  // ---------- pagination ----------
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const pageSafe = Math.max(1, Math.min(page, totalPages));
  const pageData = useMemo(() => {
    const start = (pageSafe - 1) * perPage;
    return filtered.slice(start, start + perPage);
  }, [filtered, pageSafe, perPage]);

  useEffect(() => {
    setPage(1); // reset page when filters change
  }, [query, catFilter, perPage]);

  // ---------- helpers ----------
  const toggleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
  };

  const sortIcon = (key) => {
    if (sort.key !== key) return "↕";
    return sort.dir === "asc" ? "↑" : "↓";
  };

  const openCreateProduct = () => {
    setEditingId(null);
    setForm(emptyProduct);
    setProductOpen(true);
  };

  const openEditProduct = (it) => {
    setEditingId(it.id);
    setForm({
      name: it.name ?? "",
      sku: it.sku ?? "",
      category: it.category ?? "",
      unit: it.unit ?? "pcs",
      cost_price: it.cost_price ?? "",
      sale_price: it.sale_price ?? "",
      is_active: !!it.is_active,
    });
    setProductOpen(true);
  };

  const closeProductModal = () => {
    if (saving) return;
    setProductOpen(false);
    setForm(emptyProduct);
    setEditingId(null);
  };

  const autoSku = () => {
    if (!form.name.trim()) return;
    const base = form.name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    setForm((f) => ({ ...f, sku: `${base}-${rand}` }));
  };

  const validateProduct = () => {
    if (!form.name.trim()) return "Name is required";
    if (!form.sku.trim()) return "SKU is required";
    if (String(form.cost_price).trim() === "" || isNaN(Number(form.cost_price))) return "Cost price must be a number";
    if (String(form.sale_price).trim() === "" || isNaN(Number(form.sale_price))) return "Sale price must be a number";
    return null;
  };

  // ---------- CRUD: product ----------
  const saveProduct = async (e) => {
    e?.preventDefault?.();
    const msg = validateProduct();
    if (msg) return toast.error(msg);

    setSaving(true);
    try {
      const payload = {
        ...form,
        category: form.category ? Number(form.category) : null,
        cost_price: Number(form.cost_price || 0),
        sale_price: Number(form.sale_price || 0),
      };
      if (editingId) {
        await Axios.put(`products/${editingId}/`, payload);
        toast.success("Product updated");
      } else {
        await Axios.post("products/", payload);
        toast.success("Product created");
      }
      closeProductModal();
      load();
    } catch (e) {
      console.error(e);
      toast.error("Save failed");
    } finally {
      setSaving(false);
    }
  };

  const delProduct = async (id) => {
  if (!confirm("Delete product?")) return;
  try {
    const { data } = await Axios.delete(`products/${id}/`);
    // If hard delete succeeds, DRF returns 204 with empty body.
    // If soft-delete kicks in, we get 200 with a detail message.
    toast.success(data?.detail || "Deleted");
    load();
  } catch (e) {
    const msg = e?.response?.data?.detail || "Delete failed";
    toast.error(msg);
  }
};


  // ---------- CRUD: category ----------
  const openCreateCategory = () => {
    setNewCategory("");
    setCatOpen(true);
  };

  const closeCatModal = () => {
    if (savingCat) return;
    setCatOpen(false);
    setNewCategory("");
  };

  const saveCategory = async () => {
    if (!newCategory.trim()) return toast.error("Category name required");
    setSavingCat(true);
    try {
      await Axios.post("categories/", { name: newCategory.trim() });
      toast.success("Category added");
      closeCatModal();
      await load();
    } catch (e) {
      console.error(e);
      toast.error("Failed to add category");
    } finally {
      setSavingCat(false);
    }
  };

  // ---------- Adjust stock ----------
  const openAdjust = (product) => {
    setAdjustTarget(product);
    setAdjustMode("add");
    setAdjustQty("");
    setAdjustReason("");
    setAdjustOpen(true);
  };

  const closeAdjust = () => {
    if (savingAdj) return;
    setAdjustOpen(false);
    setAdjustTarget(null);
    setAdjustQty("");
    setAdjustReason("");
  };

  const saveAdjustment = async () => {
    if (!adjustTarget) return;
    if (String(adjustQty).trim() === "" || isNaN(Number(adjustQty))) {
      return toast.error("Quantity must be a number");
    }
    const qty = Math.abs(Number(adjustQty));
    const delta = adjustMode === "add" ? qty : -qty;

    setSavingAdj(true);
    try {
      await Axios.post("adjustments/", {
        product: adjustTarget.id,
        delta,
        reason: adjustReason,
      });
      toast.success("Stock adjusted");
      closeAdjust();
      await load();
    } catch (e) {
      console.error(e);
      toast.error("Adjustment failed");
    } finally {
      setSavingAdj(false);
    }
  };

  // ---------- render ----------
  return (
    <div className="max-w-7xl mx-auto p-4">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h1 className="text-2xl font-semibold">Products</h1>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name / SKU / category"
            className="border rounded-lg px-3 py-2 w-64"
          />
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="border rounded-lg px-3 py-2"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select value={perPage} onChange={(e) => setPerPage(Number(e.target.value))} className="border rounded-lg px-3 py-2">
            {[10, 20, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}/page
              </option>
            ))}
          </select>
          <button onClick={openCreateCategory} className="px-3 py-2 border rounded">
            + Add Category
          </button>
          <button onClick={openCreateProduct} className="px-3 py-2 bg-black text-white rounded">
            + Add Product
          </button>
        </div>
      </header>

      <section className="bg-white border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                {[
                  ["id", "#"],
                  ["name", "Name"],
                  ["sku", "SKU"],
                  ["category_name", "Category"],
                  ["unit", "Unit"],
                  ["cost_price", "Cost"],
                  ["sale_price", "Price"],
                  ["stock_on_hand", "Stock"],
                  ["is_active", "Active"],
                  ["_actions", "Actions"],
                ].map(([key, label]) => (
                  <th key={key} className="p-2 text-left font-medium">
                    {key === "_actions" ? (
                      label
                    ) : (
                      <button
                        onClick={() => toggleSort(key)}
                        className="inline-flex items-center gap-1 select-none"
                        title="Click to sort"
                      >
                        {label} <span className="text-xs opacity-60">{sortIcon(key)}</span>
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td className="p-4" colSpan={10}>
                    Loading…
                  </td>
                </tr>
              )}

              {!loading && err && (
                <tr>
                  <td className="p-4 text-red-600" colSpan={10}>
                    {err}
                  </td>
                </tr>
              )}

              {!loading && !err && pageData.length === 0 && (
                <tr>
                  <td className="p-8 text-center text-gray-500" colSpan={10}>
                    No products found.
                  </td>
                </tr>
              )}

              {!loading &&
                !err &&
                pageData.map((it, idx) => (
                  <tr key={it.id} className={idx % 2 ? "bg-white" : "bg-gray-50/40"}>
                    <td className="p-2">{it.id}</td>
                    <td className="p-2">{it.name}</td>
                    <td className="p-2">{it.sku}</td>
                    <td className="p-2">{it.category_name || "-"}</td>
                    <td className="p-2">{it.unit}</td>
                    <td className="p-2 text-right">{Number(it.cost_price ?? 0).toFixed(2)}</td>
                    <td className="p-2 text-right">{Number(it.sale_price ?? 0).toFixed(2)}</td>
                    <td className="p-2 text-right">{it.stock_on_hand}</td>
                    <td className="p-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs ${
                          it.is_active ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {it.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="p-2">
                      <div className="flex flex-wrap gap-2">
                        <button className="px-2 py-1 border rounded" onClick={() => openEditProduct(it)}>
                          Edit
                        </button>
                        <button className="px-2 py-1 border rounded" onClick={() => openAdjust(it)}>
                          Adjust Stock
                        </button>
                        <button className="px-2 py-1 border rounded text-red-600" onClick={() => delProduct(it.id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* footer / pagination */}
        <div className="flex items-center justify-between gap-3 p-3 border-t bg-gray-50">
          <div className="text-sm text-gray-600">
            Showing <b>{pageData.length}</b> of <b>{filtered.length}</b> products{query || catFilter ? " (filtered)" : ""}.
          </div>
          <div className="flex items-center gap-2">
            <button
              className="px-3 py-1.5 border rounded disabled:opacity-50"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={pageSafe === 1}
            >
              Prev
            </button>
            <span className="text-sm">
              Page <b>{pageSafe}</b> / {totalPages}
            </span>
            <button
              className="px-3 py-1.5 border rounded disabled:opacity-50"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={pageSafe === totalPages}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* Product Modal */}
      {productOpen && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/40" onClick={closeProductModal} />
          <div className="absolute inset-x-0 top-14 mx-auto w-[95%] max-w-2xl">
            <div className="bg-white rounded-2xl shadow-xl border">
              <div className="px-5 py-3 border-b flex items-center justify-between">
                <h2 className="text-lg font-semibold">{editingId ? "Edit Product" : "Add Product"}</h2>
                <button onClick={closeProductModal} className="text-gray-500 hover:text-black">✕</button>
              </div>
              <form onSubmit={saveProduct} className="p-5 grid md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <label className="text-sm text-gray-600">Name</label>
                  <input
                    className="border p-2 rounded w-full"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Rice 5kg"
                  />
                </div>

                <div className="flex gap-2 items-end">
                  <div className="flex-1">
                    <label className="text-sm text-gray-600">SKU</label>
                    <input
                      className="border p-2 rounded w-full"
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      placeholder="Unique identifier"
                    />
                  </div>
                  <button type="button" className="border rounded px-3 py-2 h-10" onClick={autoSku} title="Auto-generate">
                    Auto
                  </button>
                </div>

                <div>
                  <label className="text-sm text-gray-600">Category</label>
                  <select
                    className="border p-2 rounded w-full"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    <option value="">No Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm text-gray-600">Unit</label>
                  <input
                    className="border p-2 rounded w-full"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="pcs / kg / box"
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-600">Cost Price</label>
                  <input
                    type="number"
                    className="border p-2 rounded w-full"
                    value={form.cost_price}
                    onChange={(e) => setForm({ ...form, cost_price: e.target.value })}
                    step="0.01"
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-600">Sale Price</label>
                  <input
                    type="number"
                    className="border p-2 rounded w-full"
                    value={form.sale_price}
                    onChange={(e) => setForm({ ...form, sale_price: e.target.value })}
                    step="0.01"
                  />
                </div>

                <div className="md:col-span-2 flex items-center gap-2">
                  <input
                    id="active"
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <label htmlFor="active">Active</label>
                </div>

                <div className="md:col-span-2 flex justify-end gap-2 pt-2">
                  <button type="button" className="px-4 py-2 border rounded" onClick={closeProductModal} disabled={saving}>
                    Cancel
                  </button>
                  <button className="px-4 py-2 bg-black text-white rounded disabled:opacity-50" disabled={saving}>
                    {saving ? "Saving..." : editingId ? "Update" : "Create"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {catOpen && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/40" onClick={closeCatModal} />
          <div className="absolute inset-x-0 top-20 mx-auto w-[95%] max-w-md">
            <div className="bg-white rounded-xl shadow border">
              <div className="p-4 border-b flex justify-between items-center">
                <h2 className="font-semibold">Add Category</h2>
                <button onClick={closeCatModal} className="text-gray-500 hover:text-black">✕</button>
              </div>
              <div className="p-4 space-y-3">
                <input
                  className="border p-2 rounded w-full"
                  placeholder="Category name"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <button className="px-3 py-1 border rounded" onClick={closeCatModal} disabled={savingCat}>
                    Cancel
                  </button>
                  <button className="px-3 py-1 bg-black text-white rounded disabled:opacity-50" onClick={saveCategory} disabled={savingCat}>
                    {savingCat ? "Saving..." : "Save"}
                  </button>
                </div>
                {!!categories.length && (
                  <div className="text-xs text-gray-500">
                    Tip: You can also select these in the product form:{" "}
                    {categories.slice(0, 5).map((c) => c.name).join(", ")}
                    {categories.length > 5 ? "…" : ""}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustOpen && adjustTarget && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/40" onClick={closeAdjust} />
          <div className="absolute inset-x-0 top-24 mx-auto w-[95%] max-w-md">
            <div className="bg-white rounded-xl shadow border">
              <div className="p-4 border-b">
                <h2 className="font-semibold">Adjust Stock — {adjustTarget.name} (SKU {adjustTarget.sku})</h2>
                <div className="text-sm text-gray-600">Current stock: {adjustTarget.stock_on_hand}</div>
              </div>
              <div className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 border rounded p-2">
                    <input
                      type="radio"
                      name="mode"
                      value="add"
                      checked={adjustMode === "add"}
                      onChange={() => setAdjustMode("add")}
                    />
                    Add
                  </label>
                  <label className="flex items-center gap-2 border rounded p-2">
                    <input
                      type="radio"
                      name="mode"
                      value="subtract"
                      checked={adjustMode === "subtract"}
                      onChange={() => setAdjustMode("subtract")}
                    />
                    Subtract
                  </label>
                </div>

                <div>
                  <label className="text-sm text-gray-600">Quantity</label>
                  <input
                    type="number"
                    className="border p-2 rounded w-full"
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(e.target.value)}
                    min="0"
                    step="1"
                    placeholder="e.g., 5"
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-600">Reason (optional)</label>
                  <input
                    className="border p-2 rounded w-full"
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    placeholder="e.g., Initial count, damage, correction"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button className="px-3 py-2 border rounded" onClick={closeAdjust} disabled={savingAdj}>
                    Cancel
                  </button>
                  <button className="px-3 py-2 bg-black text-white rounded disabled:opacity-50" onClick={saveAdjustment} disabled={savingAdj}>
                    {savingAdj ? "Saving..." : "Apply"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
