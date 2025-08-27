// src/pages/Dashboard.jsx
import { useEffect, useState } from "react";
import Axios from "../api/AxiosInstance";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      try {
        const { data } = await Axios.get("dashboard/");
        setStats(data);
      } catch (e) {
        console.error(e);
        setErr("Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, []);

  const money = (n) =>
    Number(n ?? 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className="max-w-6xl mx-auto p-4">
      <h1 className="text-2xl font-semibold mb-4">Dashboard</h1>

      {loading ? (
        <div className="p-4 bg-white rounded-xl border">Loading…</div>
      ) : err ? (
        <div className="p-4 bg-white rounded-xl border text-red-600">{err}</div>
      ) : (
        <>
          {/* Operational */}
          <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <Card title="Products" value={stats.products} />
            <Card title="Total Stock Qty" value={stats.total_stock_qty} />
            <Card title="Purchases" value={stats.purchases} />
            <Card title="Sales" value={stats.sales} />
          </section>

          {/* Financials */}
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <MoneyCard title="Total Sales Revenue" value={money(stats.total_sales_revenue)} />
            <MoneyCard title="Total Purchase Spend (Investments)" value={money(stats.total_purchase_spend)} />
            <MoneyCard title="COGS (Moving Avg)" value={money(stats.cogs)} />
            <ProfitCard profit={Number(stats.profit)} money={money} />
            <MoneyCard title="Inventory Value (Cost)" value={money(stats.inventory_value_cost)} />
            <Card
              title="Gross Margin %"
              value={stats.gross_margin_pct == null ? "—" : `${Number(stats.gross_margin_pct).toFixed(2)}%`}
            />
          </section>
        </>
      )}
    </div>
  );
}

function Card({ title, value }) {
  return (
    <div className="p-4 bg-white rounded-xl border">
      <div className="text-gray-600 text-sm">{title}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}

function MoneyCard({ title, value }) {
  return (
    <div className="p-4 bg-white rounded-xl border">
      <div className="text-gray-600 text-sm">{title}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
      <div className="text-xs text-gray-400 mt-1">All-time</div>
    </div>
  );
}

function ProfitCard({ profit, money }) {
  const pos = profit >= 0;
  return (
    <div className={`p-4 rounded-xl border ${pos ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
      <div className={`text-sm ${pos ? "text-green-700" : "text-red-700"}`}>Profit</div>
      <div className={`text-2xl font-bold mt-1 ${pos ? "text-green-800" : "text-red-800"}`}>
        {money(profit)}
      </div>
      <div className="text-xs text-gray-400 mt-1">Revenue − COGS</div>
    </div>
  );
}
