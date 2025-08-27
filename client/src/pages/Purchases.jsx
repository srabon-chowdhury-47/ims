import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import Axios from "../api/AxiosInstance";

export default function Purchases() {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [list, setList] = useState([]);

  const [form, setForm] = useState({
    supplier: "",
    invoice_no: "",
    date: new Date().toISOString().slice(0,10),
    notes: "",
    items: [{ product:"", quantity:1, unit_cost:0 }],
  });

  const load = async () => {
    const [p,s,pu] = await Promise.all([
      Axios.get("products/"),
      Axios.get("suppliers/"),
      Axios.get("purchases/")
    ]);
    setProducts(p.data); setSuppliers(s.data); setList(pu.data);
  };
  useEffect(()=>{ load(); },[]);

  const addRow = () => setForm(f=>({...f, items:[...f.items,{product:"",quantity:1,unit_cost:0}]}));
  const removeRow = (i) => setForm(f=>({...f, items: f.items.filter((_,idx)=>idx!==i)}));

  const save = async (e) => {
    e.preventDefault();
    try{
      const payload = {
        ...form,
        supplier: form.supplier || null,
        items: form.items.map(x=>({ ...x, product: Number(x.product), quantity: Number(x.quantity), unit_cost: Number(x.unit_cost) }))
      };
      await Axios.post("purchases/", payload);
      toast.success("Purchase saved");
      setForm({ supplier:"", invoice_no:"", date:new Date().toISOString().slice(0,10), notes:"", items:[{product:"",quantity:1,unit_cost:0}] });
      load();
    }catch(err){ toast.error("Failed"); console.error(err); }
  };

  return (
    <div className="max-w-6xl mx-auto p-4">
      <h1 className="text-2xl font-semibold mb-4">Purchases</h1>

      <form onSubmit={save} className="bg-white border rounded-xl p-4 space-y-3 mb-6">
        <div className="grid md:grid-cols-4 gap-3">
          <select className="border p-2 rounded" value={form.supplier} onChange={e=>setForm({...form,supplier:e.target.value})}>
            <option value="">Select Supplier (optional)</option>
            {suppliers.map(s=> <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input className="border p-2 rounded" placeholder="Invoice No" value={form.invoice_no} onChange={e=>setForm({...form,invoice_no:e.target.value})}/>
          <input type="date" className="border p-2 rounded" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/>
          <input className="border p-2 rounded" placeholder="Notes" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-2 text-left">Product</th>
                <th className="p-2 text-right">Qty</th>
                <th className="p-2 text-right">Unit Cost</th>
                <th className="p-2 text-right">Subtotal</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {form.items.map((row, i)=>(
                <tr key={i} className="border-t">
                  <td className="p-2">
                    <select className="border p-2 rounded w-full" value={row.product} onChange={e=>{
                      const v=e.target.value; setForm(f=>{ const items=[...f.items]; items[i]={...items[i], product:v}; return {...f, items}; });
                    }}>
                      <option value="">Select product</option>
                      {products.map(p=> <option value={p.id} key={p.id}>{p.name}</option>)}
                    </select>
                  </td>
                  <td className="p-2 text-right">
                    <input type="number" className="border p-2 rounded w-28 text-right" value={row.quantity} onChange={e=>{
                      const v=e.target.value; setForm(f=>{ const items=[...f.items]; items[i]={...items[i], quantity:v}; return {...f, items}; });
                    }} />
                  </td>
                  <td className="p-2 text-right">
                    <input type="number" className="border p-2 rounded w-28 text-right" value={row.unit_cost} onChange={e=>{
                      const v=e.target.value; setForm(f=>{ const items=[...f.items]; items[i]={...items[i], unit_cost:v}; return {...f, items}; });
                    }} />
                  </td>
                  <td className="p-2 text-right">{(Number(row.quantity||0)*Number(row.unit_cost||0)).toFixed(2)}</td>
                  <td className="p-2 text-center">
                    <button type="button" className="px-2 py-1 border rounded" onClick={()=>removeRow(i)}>X</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex gap-3">
          <button type="button" className="px-3 py-2 border rounded" onClick={addRow}>+ Add Item</button>
          <button className="px-3 py-2 bg-black text-white rounded">Save Purchase</button>
        </div>
      </form>

      <h2 className="font-semibold mb-2">Recent Purchases</h2>
      <div className="bg-white border rounded-xl overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-2 text-left">#</th>
              <th className="p-2 text-left">Supplier</th>
              <th className="p-2 text-left">Invoice</th>
              <th className="p-2">Date</th>
              <th className="p-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {list.map((p)=>(
              <tr key={p.id} className="border-t">
                <td className="p-2">{p.id}</td>
                <td className="p-2">{p.supplier || "-"}</td>
                <td className="p-2">{p.invoice_no || "-"}</td>
                <td className="p-2">{p.date}</td>
                <td className="p-2 text-right">{p.total?.toFixed?.(2) ?? p.total}</td>
              </tr>
            ))}
            {!list.length && <tr><td className="p-4" colSpan={5}>No purchases.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
