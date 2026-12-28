import { useState } from "react";
import { Upload, X } from "lucide-react";
import {
  createAdminProduct,
  updateAdminProduct,
  uploadAdminProductImage,
} from "../lib/api";
import type { Product, TaxonomyResponse } from "../types";

interface Props {
  taxonomy: TaxonomyResponse | null;
  product?: Product | null; // null = thêm mới, có giá trị = chỉnh sửa
  onClose: () => void;
  onSaved: () => void;
}

export function ProductFormModal({ taxonomy, product, onClose, onSaved }: Props) {
  const isEdit = !!product;

  const [sku, setSku] = useState(product?.sku ?? "");
  const [name, setName] = useState(product?.name ?? "");
  const [categorySlug, setCategorySlug] = useState(
    product?.category_slug ?? taxonomy?.categories[0]?.slug ?? "den-trang-tri"
  );
  const [styleSlugs, setStyleSlugs] = useState<string[]>(
    product?.style_slugs ?? []
  );
  const [roomTypes, setRoomTypes] = useState<string[]>(
    product?.room_types ?? ["phong_khach"]
  );
  const [colorSlug, setColorSlug] = useState(product?.color_slug ?? "");
  const [materialSlug, setMaterialSlug] = useState(
    product?.material_slug ?? ""
  );
  const [dimensions, setDimensions] = useState(product?.dimensions ?? "");
  const [price, setPrice] = useState(String(product?.price ?? 0));
  const [stockQty, setStockQty] = useState(String(product?.stock_qty ?? 0));
  const [imageUrl, setImageUrl] = useState(product?.image_url ?? "");
  const [sourceName, setSourceName] = useState(product?.source_name ?? "");
  const [externalUrl, setExternalUrl] = useState(product?.external_url ?? "");
  const [rating, setRating] = useState(
    product?.rating != null ? String(product.rating) : ""
  );
  const [reviewsCount, setReviewsCount] = useState(
    product?.reviews_count != null ? String(product.reviews_count) : ""
  );
  const [description, setDescription] = useState(product?.description ?? "");
  const [isActive, setIsActive] = useState(product?.is_active ?? true);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(
      list.includes(value) ? list.filter((x) => x !== value) : [...list, value]
    );
  };

  const handleUpload = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const res = await uploadAdminProductImage(file);
      setImageUrl(res.image_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload ảnh thất bại.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (isEdit && product) {
        await updateAdminProduct(product.id, {
          name: name.trim(),
          category_slug: categorySlug,
          style_slugs: styleSlugs,
          room_types: roomTypes,
          color_slug: colorSlug || null,
          material_slug: materialSlug || null,
          dimensions: dimensions.trim() || null,
          price: Number(price) || 0,
          image_url: imageUrl.trim() || null,
          source_name: sourceName.trim() || null,
          external_url: externalUrl.trim() || null,
          rating: rating.trim() ? Number(rating) : null,
          reviews_count: reviewsCount.trim() ? Number(reviewsCount) : null,
          description: description.trim(),
          is_active: isActive,
        });
      } else {
        await createAdminProduct({
          sku: sku.trim().toUpperCase(),
          name: name.trim(),
          category_slug: categorySlug,
          style_slugs: styleSlugs,
          room_types: roomTypes,
          color_slug: colorSlug || null,
          material_slug: materialSlug || null,
          dimensions: dimensions.trim() || null,
          price: Number(price) || 0,
          stock_qty: Number(stockQty) || 0,
          image_url: imageUrl.trim() || null,
          source_name: sourceName.trim() || null,
          external_url: externalUrl.trim() || null,
          rating: rating.trim() ? Number(rating) : null,
          reviews_count: reviewsCount.trim() ? Number(reviewsCount) : null,
          description: description.trim(),
        });
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu sản phẩm.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E6E0D6] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#EFEAE2] px-6 py-4">
          <h2 className="text-lg font-bold text-[#262320]">
            {isEdit ? `Chỉnh sửa: ${product.sku}` : "Thêm sản phẩm decor mới"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#7A7168] hover:bg-[#F2EDE5]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {error && (
            <div className="rounded-xl border border-[#E7C2B5] bg-[#FDF2EE] px-3.5 py-2.5 text-xs text-[#8F3D23]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Mã SKU *
              </label>
              <input
                type="text"
                required
                disabled={isEdit}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="DEC-DEN-006"
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm disabled:opacity-60"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Tên sản phẩm *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Đèn bàn gốm mộc chao vải"
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Danh mục *
              </label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
              >
                {taxonomy?.categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Tông màu
              </label>
              <select
                value={colorSlug}
                onChange={(e) => setColorSlug(e.target.value)}
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
              >
                <option value="">— Chưa chọn —</option>
                {taxonomy?.color_tones.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Chất liệu
              </label>
              <select
                value={materialSlug}
                onChange={(e) => setMaterialSlug(e.target.value)}
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
              >
                <option value="">— Chưa chọn —</option>
                {taxonomy?.materials.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Giá bán / tham khảo (VNĐ) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="1000"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            {!isEdit && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#574F47]">
                  Tồn kho khởi tạo
                </label>
                <input
                  type="number"
                  min="0"
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
            )}
            <div className={isEdit ? "sm:col-span-2" : ""}>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Kích thước
              </label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="VD: Cao 42cm x Rộng 25cm"
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Phong cách */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#574F47]">
              Phong cách decor phù hợp
            </label>
            <div className="flex flex-wrap gap-1.5">
              {taxonomy?.styles.map((s) => {
                const active = styleSlugs.includes(s.slug);
                return (
                  <button
                    key={s.slug}
                    type="button"
                    onClick={() => toggleItem(styleSlugs, s.slug, setStyleSlugs)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-[#5C6F5B] text-white"
                        : "bg-[#F2EDE5] text-[#574F47] hover:bg-[#E5DED2]"
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Loại phòng */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#574F47]">
              Loại phòng phù hợp
            </label>
            <div className="flex flex-wrap gap-1.5">
              {taxonomy?.room_types.map((r) => {
                const active = roomTypes.includes(r.slug);
                return (
                  <button
                    key={r.slug}
                    type="button"
                    onClick={() => toggleItem(roomTypes, r.slug, setRoomTypes)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-[#262320] text-white"
                        : "bg-[#F2EDE5] text-[#574F47] hover:bg-[#E5DED2]"
                    }`}
                  >
                    {r.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ảnh sản phẩm */}
          <div className="space-y-2 rounded-2xl bg-[#FAF8F5] p-3.5">
            <label className="block text-xs font-medium text-[#574F47]">
              Ảnh sản phẩm (Dán URL hoặc Upload lên bucket{" "}
              <code>product-images</code>)
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="flex-1 rounded-xl border border-[#DDD6CA] bg-white px-3 py-2 text-sm"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DDD6CA] bg-white px-3 py-2 text-xs font-semibold text-[#262320] hover:border-[#5C6F5B]">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Đang tải..." : "Upload"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleUpload(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Preview"
                className="h-24 w-24 rounded-xl border border-[#E6E0D6] object-cover"
              />
            )}
          </div>

          {/* Link nơi bán ngoài + rating */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Tên nguồn / Shop bán
              </label>
              <input
                type="text"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="VD: JYSK Việt Nam / Shopee Mall"
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Liên kết nơi bán gốc (external_url)
              </label>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Điểm đánh giá (0–5, để trống nếu không có)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="5"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Số lượt đánh giá
              </label>
              <input
                type="number"
                min="0"
                value={reviewsCount}
                onChange={(e) => setReviewsCount(e.target.value)}
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#574F47]">
              Mô tả sản phẩm
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Chất liệu, ánh sáng, không gian khuyên dùng..."
              className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
          </div>

          {isEdit && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#4A423A]">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#5C6F5B]"
              />
              Đang hiển thị trên trang khách &amp; cho phép AI gợi ý
            </label>
          )}

          <div className="flex justify-end gap-2 border-t border-[#EFEAE2] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DDD6CA] px-4 py-2 text-sm font-medium text-[#574F47] hover:bg-[#F2EDE5]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#262320] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#3B3631] disabled:opacity-60"
            >
              {saving ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Tạo sản phẩm"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
