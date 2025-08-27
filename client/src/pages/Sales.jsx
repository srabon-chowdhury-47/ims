import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import Axios from "../api/AxiosInstance";

export default function Sales() {
  const [products, setProducts] = useState([]);
  const [list, setList] = useState([]);

  const [form, setForm] = useState({
    customer_name: "",
    invoice_no: "",
    date: new Date().toISOString().slice(0, 10),
    notes: "",
    items: [{ product: "", quantity: 1, unit_price: 0 }],
  });

  const load = async () => {
    try {
      const [p, s] = await Promise.all([Axios.get("products/"), Axios.get("sales/")]);
      setProducts(p.data || []);
      setList(s.data || []);
    } catch (e) {
      console.error(e);
      toast.error("Failed to load sales/products");
    }
  };
  useEffect(() => { load(); }, []);

  const addRow = () =>
    setForm((f) => ({ ...f, items: [...f.items, { product: "", quantity: 1, unit_price: 0 }] }));

  const removeRow = (i) =>
    setForm((f) => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));

  // 👉 Auto-fill unit_price from selected product's sale_price
  const onChangeProduct = (i, productId) => {
    const pid = Number(productId) || "";
    const prod = products.find((p) => p.id === pid);
    const autoPrice = prod ? Number(prod.sale_price || 0) : 0;

    setForm((f) => {
      const items = [...f.items];
      items[i] = { ...items[i], product: pid, unit_price: autoPrice };
      return { ...f, items };
    });
  };

  const onChangeQty = (i, qty) =>
    setForm((f) => {
      const items = [...f.items];
      items[i] = { ...items[i], quantity: qty };
      return { ...f, items };
    });

  const onChangeUnitPrice = (i, price) =>
    setForm((f) => {
      const items = [...f.items];
      items[i] = { ...items[i], unit_price: price };
      return { ...f, items };
    });

  const lineSubtotal = (row) =>
    (Number(row.quantity || 0) * Number(row.unit_price || 0)).toFixed(2);

  const docTotal = () =>
    form.items.reduce((sum, r) => sum + (Number(r.quantity || 0) * Number(r.unit_price || 0)), 0).toFixed(2);

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        items: form.items.map((x) => ({
          ...x,
          product: Number(x.product),
          quantity: Number(x.quantity),
          unit_price: Number(x.unit_price),
        })),
      };
      await Axios.post("sales/", payload);
      toast.success("Sale saved");
      setForm({
        customer_name: "",
        invoice_no: "",
        date: new Date().toISOString().slice(0, 10),
        notes: "",
        items: [{ product: "", quantity: 1, unit_price: 0 }],
      });
      load();
    } catch (err) {
      console.error(err);
      toast.error("Failed");
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4">
      <h1 className="text-2xl font-semibold mb-4">Sales</h1>

      <form onSubmit={save} className="bg-white border rounded-xl p-4 space-y-3 mb-6">
        <div className="grid md:grid-cols-4 gap-3">
          <input
            className="border p-2 rounded"
            placeholder="Customer (optional)"
            value={form.customer_name}
            onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
          />
          <input
            className="border p-2 rounded"
            placeholder="Invoice No"
            value={form.invoice_no}
            onChange={(e) => setForm({ ...form, invoice_no: e.target.value })}
          />
          <input
            type="date"
            className="border p-2 rounded"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
          <input
            className="border p-2 rounded"
            placeholder="Notes"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-2 text-left">Product</th>
                <th className="p-2 text-right">Qty</th>
                <th className="p-2 text-right">Unit Price</th>
                <th className="p-2 text-right">Subtotal</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {form.items.map((row, i) => (
                <tr key={i} className="border-t">
                  <td className="p-2">
                    <select
                      className="border p-2 rounded w-full"
                      value={row.product}
                      onChange={(e) => onChangeProduct(i, e.target.value)}
                    >
                      <option value="">Select product</option>
                      {products.map((p) => (
                        <option value={p.id} key={p.id}>
                          {p.name} (stock {p.stock_on_hand}, price {Number(p.sale_price || 0).toFixed(2)})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-2 text-right">
                    <input
                      type="number"
                      className="border p-2 rounded w-28 text-right"
                      value={row.quantity}
                      onChange={(e) => onChangeQty(i, e.target.value)}
                      min="0"
                    />
                  </td>
                  <td className="p-2 text-right">
                    <input
                      type="number"
                      className="border p-2 rounded w-28 text-right"
                      value={row.unit_price}
                      onChange={(e) => onChangeUnitPrice(i, e.target.value)}
                      step="0.01"
                    />
                    <div className="text-xs text-gray-500 mt-1">
                      {/* helper hint to show auto price */}
                      {(() => {
                        const prod = products.find((p) => p.id === Number(row.product));
                        return prod ? `Default: ${Number(prod.sale_price || 0).toFixed(2)}` : "";
                      })()}
                    </div>
                  </td>
                  <td className="p-2 text-right">{lineSubtotal(row)}</td>
                  <td className="p-2 text-center">
                    <button type="button" className="px-2 py-1 border rounded" onClick={() => removeRow(i)}>
                      X
                    </button>
                  </td>
                </tr>
              ))}
              {/* optional total row */}
              <tr className="border-t bg-gray-50">
                <td className="p-2 text-right font-medium" colSpan={3}>
                  Total
                </td>
                <td className="p-2 text-right font-bold">{docTotal()}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex gap-3">
          <button type="button" className="px-3 py-2 border rounded" onClick={addRow}>
            + Add Item
          </button>
          <button className="px-3 py-2 bg-black text-white rounded">Save Sale</button>
        </div>
      </form>

      <h2 className="font-semibold mb-2">Recent Sales</h2>
      <div className="bg-white border rounded-xl overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-2 text-left">#</th>
              <th className="p-2 text-left">Customer</th>
              <th className="p-2 text-left">Invoice</th>
              <th className="p-2">Date</th>
              <th className="p-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="p-2">{s.id}</td>
                <td className="p-2">{s.customer_name || "-"}</td>
                <td className="p-2">{s.invoice_no || "-"}</td>
                <td className="p-2">{s.date}</td>
                <td className="p-2 text-right">{s.total?.toFixed?.(2) ?? s.total}</td>
              </tr>
            ))}
            {!list.length && (
              <tr>
                <td className="p-4" colSpan={5}>
                  No sales.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
