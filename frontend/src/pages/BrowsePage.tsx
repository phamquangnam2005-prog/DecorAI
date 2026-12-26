import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Search, Sparkles, Star } from "lucide-react";
import { fetchProducts, fetchTaxonomy } from "../lib/api";
import type { Product, TaxonomyResponse } from "../types";

export function BrowsePage() {
  const [taxonomy, setTaxonomy] = useState<TaxonomyResponse | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [mode, setMode] = useState<"database" | "demo">("demo");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [roomType, setRoomType] = useState("");
  const [style, setStyle] = useState("");
  const [category, setCategory] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);

  useEffect(() => {
    fetchTaxonomy()
      .then(setTaxonomy)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchProducts({
      q,
      room_type: roomType,
      style,
      category,
      max_price: maxPrice ? Number(maxPrice) : undefined,
      in_stock_only: inStockOnly,
    })
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setMode(res.mode);
      })
      .catch((err: Error) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, roomType, style, category, maxPrice, inStockOnly]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Hero Banner */}
      <section className="flex flex-col justify-between gap-6 rounded-3xl border border-[#E6E0D6] bg-gradient-to-br from-[#F4EFE6] to-[#EAE2D5] p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-[#5C6F5B]">
            <Sparkles className="h-3.5 w-3.5" />
            Hệ thống quản lý &amp; tư vấn decor bằng AI
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#262320] sm:text-3xl">
            Tìm món decor hợp không gian của bạn
          </h1>
          <p className="text-sm leading-relaxed text-[#574F47] sm:text-base">
            Tự lọc nhanh theo phong cách, loại phòng và ngân sách — hoặc gửi ảnh
            phòng để Trợ lý AI đánh dấu vị trí nên đặt đồ và gợi ý sản phẩm còn
            hàng kèm liên kết xem chi tiết.
          </p>
        </div>
        <Link
          to="/advisor"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#262320] px-6 py-3.5 text-sm font-semibold text-[#FAF8F5] shadow-md transition hover:bg-[#3B3631]"
        >
          <Sparkles className="h-4 w-4 text-[#E6B88A]" />
          Gửi ảnh hỏi Trợ lý AI
        </Link>
      </section>

      {/* Bộ lọc (Baseline so sánh với AI ở Chương 4) */}
      <section className="rounded-2xl border border-[#E6E0D6] bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-6">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B8178]" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm đèn, thảm, bình gốm, SKU..."
              className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#5C6F5B]"
            />
          </div>

          <select
            value={roomType}
            onChange={(e) => setRoomType(e.target.value)}
            className="rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none focus:border-[#5C6F5B]"
          >
            <option value="">Tất cả loại phòng</option>
            {taxonomy?.room_types.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            className="rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none focus:border-[#5C6F5B]"
          >
            <option value="">Tất cả phong cách</option>
            {taxonomy?.styles.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none focus:border-[#5C6F5B]"
          >
            <option value="">Tất cả danh mục</option>
            {taxonomy?.categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none focus:border-[#5C6F5B]"
          >
            <option value="">Mọi mức giá</option>
            <option value="500000">Dưới 500.000đ</option>
            <option value="1000000">Dưới 1.000.000đ</option>
            <option value="1500000">Dưới 1.500.000đ</option>
            <option value="3000000">Dưới 3.000.000đ</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E655D]">
          <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="h-4 w-4 accent-[#5C6F5B]"
            />
            Chỉ hiện sản phẩm còn hàng
          </label>
          <span>
            Tìm thấy <strong>{products.length}</strong> sản phẩm (
            {mode === "database" ? "PostgreSQL" : "dữ liệu mẫu"})
          </span>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-[#E7C2B5] bg-[#FDF2EE] p-4 text-sm text-[#8F3D23]">
          Không kết nối được Backend: {error}. Hãy chắc chắn FastAPI đang chạy ở{" "}
          <code>http://localhost:8000</code>.
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-2xl border border-[#E6E0D6] bg-white"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D6CEC2] bg-white p-10 text-center text-sm text-[#6E655D]">
          Không có sản phẩm khớp bộ lọc. Hãy thử nới mức giá hoặc hỏi Trợ lý AI.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div
              key={p.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#E6E0D6] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <Link to={`/products/${p.id}`} className="relative aspect-square overflow-hidden bg-[#F4F1EB]">
                <img
                  src={p.image_url}
                  alt={p.name}
                  className="h-full w-full object-cover"
                />
                {p.stock_qty === 0 && (
                  <span className="absolute left-3 top-3 rounded-full bg-[#262320]/85 px-2.5 py-1 text-xs font-medium text-white">
                    Tạm hết hàng
                  </span>
                )}
              </Link>
              <div className="flex flex-1 flex-col p-4">
                <div className="text-[11px] font-medium uppercase tracking-wide text-[#7A7168]">
                  {p.category_name}
                </div>
                <Link
                  to={`/products/${p.id}`}
                  className="mt-1 line-clamp-2 font-semibold text-[#262320] hover:text-[#5C6F5B]"
                >
                  {p.name}
                </Link>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-lg font-bold text-[#B86B4B]">
                    {p.price_display}
                  </span>
                  {p.rating != null && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4A423A]">
                      {p.rating.toFixed(1)}
                      <Star className="h-3.5 w-3.5 fill-[#D99B26] text-[#D99B26]" />
                      {p.reviews_count != null && `(${p.reviews_count})`}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {p.style_slugs.map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-[#F2EDE5] px-2 py-0.5 text-[11px] text-[#574F47]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-[#F0EBE2] pt-3 text-xs text-[#6E655D]">
                  <span>Tồn: {p.stock_qty}</span>
                  {p.external_url && (
                    <a
                      href={p.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#5C6F5B] hover:underline"
                    >
                      Nơi bán <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
