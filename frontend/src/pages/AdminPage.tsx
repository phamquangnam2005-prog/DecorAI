import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchDashboardStats, fetchProducts } from "../lib/api";
import type { DashboardStats, Product } from "../types";

export function AdminPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchDashboardStats(), fetchProducts({})])
      .then(([s, p]) => {
        setStats(s);
        setProducts(p.items);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-[#262320]">
          Quản trị Sản phẩm, Tồn kho &amp; Thống kê
        </h1>
        <p className="mt-1 text-sm text-[#6E655D]">
          Trung tâm dữ liệu nuôi cổng Khách tham khảo và Trợ lý AI (Single Source
          of Truth).
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#E7C2B5] bg-[#FDF2EE] p-4 text-sm text-[#8F3D23]">
          {error}
        </div>
      )}

      {stats && (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 shadow-sm">
              <div className="text-xs text-[#7A7168]">Tổng sản phẩm</div>
              <div className="mt-1 text-2xl font-bold text-[#262320]">
                {stats.total_products}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 shadow-sm">
              <div className="text-xs text-[#7A7168]">Còn hàng</div>
              <div className="mt-1 text-2xl font-bold text-[#5C6F5B]">
                {stats.in_stock_products}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 shadow-sm">
              <div className="text-xs text-[#7A7168]">Sắp hết (&le;5)</div>
              <div className="mt-1 text-2xl font-bold text-[#C88424]">
                {stats.low_stock_products}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 shadow-sm">
              <div className="text-xs text-[#7A7168]">Hết hàng</div>
              <div className="mt-1 text-2xl font-bold text-[#B84A39]">
                {stats.out_of_stock_products}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-sm font-semibold text-[#262320]">
                Phân bố sản phẩm theo phong cách
              </h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.by_style}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#5C6F5B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-sm font-semibold text-[#262320]">
                Phân bố sản phẩm theo danh mục
              </h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.by_category}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#B86B4B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#E6E0D6] bg-white shadow-sm">
        <div className="border-b border-[#EFEAE2] px-5 py-3.5 text-sm font-semibold text-[#262320]">
          Danh sách sản phẩm &amp; tồn kho
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F5] text-xs uppercase text-[#7A7168]">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Tên sản phẩm</th>
                <th className="px-4 py-3">Danh mục</th>
                <th className="px-4 py-3">Giá</th>
                <th className="px-4 py-3">Tồn kho</th>
                <th className="px-4 py-3">Nguồn bán</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EDE5]">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-[#FCFBF9]">
                  <td className="px-4 py-3 font-mono text-xs text-[#6E655D]">
                    {p.sku}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#262320]">
                    {p.name}
                  </td>
                  <td className="px-4 py-3 text-[#574F47]">{p.category_name}</td>
                  <td className="px-4 py-3 font-semibold text-[#B86B4B]">
                    {p.price_display}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        p.stock_qty === 0
                          ? "bg-[#FCECE9] text-[#A23B2B]"
                          : p.stock_qty <= 5
                          ? "bg-[#FFF3DC] text-[#8F5F0D]"
                          : "bg-[#E6EFE6] text-[#355034]"
                      }`}
                    >
                      {p.stock_qty}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#6E655D]">
                    {p.source_name || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
