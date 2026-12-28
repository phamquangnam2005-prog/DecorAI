import { useCallback, useEffect, useState } from "react";
import {
  ArchiveRestore,
  BarChart3,
  Boxes,
  ExternalLink,
  EyeOff,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  deleteAdminProduct,
  fetchAdminProducts,
  fetchDashboardStats,
  fetchInventoryTransactions,
  fetchTaxonomy,
  updateAdminProduct,
} from "../lib/api";
import type {
  DashboardStats,
  InventoryTx,
  Product,
  TaxonomyResponse,
} from "../types";
import { ProductFormModal } from "../components/ProductFormModal";
import { InventoryModal } from "../components/InventoryModal";

type Tab = "dashboard" | "products" | "inventory";

export function AdminPage() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [taxonomy, setTaxonomy] = useState<TaxonomyResponse | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<InventoryTx[]>([]);
  const [searchQ, setSearchQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [invModalSku, setInvModalSku] = useState<string | null>(null);
  const [invModalOpen, setInvModalOpen] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, p, tx, tax] = await Promise.all([
        fetchDashboardStats(),
        fetchAdminProducts(searchQ || undefined, true),
        fetchInventoryTransactions(100),
        fetchTaxonomy(),
      ]);
      setStats(s);
      setProducts(p.items);
      setTransactions(tx);
      setTaxonomy(tax);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải dữ liệu.");
    } finally {
      setLoading(false);
    }
  }, [searchQ]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleActive = async (p: Product) => {
    setError(null);
    try {
      if (p.is_active) {
        await deleteAdminProduct(p.id, false);
        showToast(`Đã ẩn sản phẩm ${p.sku}`);
      } else {
        await updateAdminProduct(p.id, { is_active: true });
        showToast(`Đã hiển thị lại sản phẩm ${p.sku}`);
      }
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Thao tác thất bại.");
    }
  };

  const handleHardDelete = async (p: Product) => {
    if (!window.confirm(`Xóa vĩnh viễn "${p.name}" (${p.sku})?`)) return;
    setError(null);
    try {
      await deleteAdminProduct(p.id, true);
      showToast(`Đã xóa vĩnh viễn ${p.sku}`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa sản phẩm.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-[#262320]">
            Quản trị Sản phẩm, Tồn kho &amp; Thống kê
          </h1>
          <p className="mt-1 text-sm text-[#6E655D]">
            Khu vực được bảo vệ bằng JWT (chỉ tài khoản <code>admin</code> /{" "}
            <code>staff</code>).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setInvModalSku(null);
              setInvModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CA] bg-white px-4 py-2 text-sm font-semibold text-[#262320] transition hover:border-[#5C6F5B]"
          >
            <Boxes className="h-4 w-4" />
            Lập phiếu kho
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setProductModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#262320] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#3B3631]"
          >
            <Plus className="h-4 w-4" />
            Thêm sản phẩm
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-2xl border border-[#E6E0D6] bg-white p-1.5 shadow-sm sm:w-fit">
        {(
          [
            { id: "dashboard", label: "Tổng quan", icon: BarChart3 },
            { id: "products", label: `Sản phẩm (${products.length})`, icon: Package },
            { id: "inventory", label: `Lịch sử kho (${transactions.length})`, icon: Boxes },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
              tab === id
                ? "bg-[#5C6F5B] text-white shadow-sm"
                : "text-[#574F47] hover:bg-[#F2EDE5]"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {toast && (
        <div className="rounded-2xl border border-[#C6DBC4] bg-[#EDF5EC] px-4 py-3 text-sm font-medium text-[#2E4F2C]">
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-[#E7C2B5] bg-[#FDF2EE] p-4 text-sm text-[#8F3D23]">
          {error}
        </div>
      )}

      {/* TAB 1: DASHBOARD */}
      {tab === "dashboard" && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 shadow-sm">
              <div className="text-xs text-[#7A7168]">Sản phẩm đang hiển thị</div>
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
              <div className="h-60">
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
              <div className="h-60">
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
        </div>
      )}

      {/* TAB 2: PRODUCTS CRUD */}
      {tab === "products" && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B8178]" />
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Tìm theo tên, SKU, danh mục..."
              className="w-full rounded-xl border border-[#DDD6CA] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#5C6F5B]"
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E6E0D6] bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAF8F5] text-xs uppercase text-[#7A7168]">
                  <tr>
                    <th className="px-4 py-3">Sản phẩm</th>
                    <th className="px-4 py-3">Danh mục</th>
                    <th className="px-4 py-3">Giá</th>
                    <th className="px-4 py-3">Tồn kho</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EDE5]">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[#7A7168]">
                        Đang tải...
                      </td>
                    </tr>
                  ) : products.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[#7A7168]">
                        Chưa có sản phẩm phù hợp.
                      </td>
                    </tr>
                  ) : (
                    products.map((p) => (
                      <tr key={p.id} className={p.is_active ? "hover:bg-[#FCFBF9]" : "bg-[#FAF8F5] opacity-70"}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.image_url}
                              alt={p.name}
                              className="h-11 w-11 shrink-0 rounded-lg border border-[#E6E0D6] object-cover"
                            />
                            <div className="min-w-0">
                              <div className="truncate font-medium text-[#262320]">
                                {p.name}
                              </div>
                              <div className="flex items-center gap-2 text-xs text-[#7A7168]">
                                <span className="font-mono">{p.sku}</span>
                                {p.external_url && (
                                  <a
                                    href={p.external_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-0.5 text-[#5C6F5B] hover:underline"
                                  >
                                    {p.source_name || "Link"}
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#574F47]">{p.category_name}</td>
                        <td className="px-4 py-3 font-semibold text-[#B86B4B]">
                          {p.price_display}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => {
                              setInvModalSku(p.sku);
                              setInvModalOpen(true);
                            }}
                            title="Bấm để lập phiếu nhập/xuất/kiểm kê"
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition hover:ring-2 hover:ring-[#5C6F5B]/30 ${
                              p.stock_qty === 0
                                ? "bg-[#FCECE9] text-[#A23B2B]"
                                : p.stock_qty <= 5
                                ? "bg-[#FFF3DC] text-[#8F5F0D]"
                                : "bg-[#E6EFE6] text-[#355034]"
                            }`}
                          >
                            {p.stock_qty}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              p.is_active
                                ? "bg-[#E6EFE6] text-[#355034]"
                                : "bg-[#EAE5DC] text-[#6E655D]"
                            }`}
                          >
                            {p.is_active ? "Hiển thị" : "Đang ẩn"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(p);
                                setProductModalOpen(true);
                              }}
                              title="Chỉnh sửa"
                              className="rounded-lg p-1.5 text-[#574F47] hover:bg-[#F2EDE5] hover:text-[#262320]"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(p)}
                              title={p.is_active ? "Ẩn sản phẩm" : "Hiển thị lại"}
                              className="rounded-lg p-1.5 text-[#574F47] hover:bg-[#F2EDE5] hover:text-[#5C6F5B]"
                            >
                              {p.is_active ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <ArchiveRestore className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleHardDelete(p)}
                              title="Xóa vĩnh viễn"
                              className="rounded-lg p-1.5 text-[#574F47] hover:bg-[#FDF2EE] hover:text-[#A23B2B]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: INVENTORY HISTORY */}
      {tab === "inventory" && (
        <div className="overflow-hidden rounded-2xl border border-[#E6E0D6] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F5] text-xs uppercase text-[#7A7168]">
                <tr>
                  <th className="px-4 py-3">Thời gian</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-4 py-3">Loại</th>
                  <th className="px-4 py-3">Thay đổi</th>
                  <th className="px-4 py-3">Tồn sau</th>
                  <th className="px-4 py-3">Ghi chú</th>
                  <th className="px-4 py-3">Người tạo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE5]">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-[#7A7168]">
                      Chưa có phiếu nhập / xuất / kiểm kê kho nào. Bấm{" "}
                      <strong>“Lập phiếu kho”</strong> để ghi nhận giao dịch đầu
                      tiên.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#FCFBF9]">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[#6E655D]">
                        {new Date(tx.created_at).toLocaleString("vi-VN")}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#574F47]">
                        {tx.sku}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#262320]">
                        {tx.product_name}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            tx.tx_type === "IN"
                              ? "bg-[#E6EFE6] text-[#355034]"
                              : tx.tx_type === "OUT"
                              ? "bg-[#FCECE9] text-[#A23B2B]"
                              : "bg-[#EAE5DC] text-[#262320]"
                          }`}
                        >
                          {tx.tx_type === "IN"
                            ? "Nhập"
                            : tx.tx_type === "OUT"
                            ? "Xuất"
                            : "Kiểm kê"}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {tx.quantity_change > 0
                          ? `+${tx.quantity_change}`
                          : tx.quantity_change}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#262320]">
                        {tx.balance_after}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6E655D]">
                        {tx.note || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6E655D]">
                        {tx.created_by_email || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {productModalOpen && (
        <ProductFormModal
          taxonomy={taxonomy}
          product={editingProduct}
          onClose={() => setProductModalOpen(false)}
          onSaved={() => {
            setProductModalOpen(false);
            showToast(editingProduct ? "Đã cập nhật sản phẩm" : "Đã thêm sản phẩm mới");
            loadAll();
          }}
        />
      )}

      {invModalOpen && (
        <InventoryModal
          products={products}
          initialSku={invModalSku || undefined}
          onClose={() => setInvModalOpen(false)}
          onSaved={() => {
            setInvModalOpen(false);
            showToast("Đã ghi phiếu kho thành công");
            loadAll();
          }}
        />
      )}
    </div>
  );
}
