import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, Star } from "lucide-react";
import { fetchProductDetail } from "../lib/api";
import type { Product } from "../types";

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchProductDetail(id)
      .then(setProduct)
      .catch((err: Error) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-[#5C6F5B] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Quay lại danh sách
        </Link>
        <div className="mt-4 rounded-2xl border border-[#E7C2B5] bg-[#FDF2EE] p-5 text-sm text-[#8F3D23]">
          {error}
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-[#7A7168]">
        Đang tải chi tiết sản phẩm...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C6F5B] hover:underline">
        <ArrowLeft className="h-4 w-4" /> Quay lại Khám phá SP
      </Link>

      <div className="grid grid-cols-1 gap-8 rounded-3xl border border-[#E6E0D6] bg-white p-6 shadow-sm md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-2xl bg-[#F4F1EB]">
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col">
          <div className="text-xs font-semibold uppercase tracking-wide text-[#7A7168]">
            {product.category_name} · SKU: {product.sku}
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#262320]">
            {product.name}
          </h1>
          <div className="mt-3 text-2xl font-bold text-[#B86B4B]">
            {product.price_display}
          </div>

          {product.rating != null && (
            <div className="mt-2 flex items-center gap-1 text-sm text-[#4A423A]">
              <span className="font-semibold">{product.rating.toFixed(1)}</span>
              <Star className="h-4 w-4 fill-[#D99B26] text-[#D99B26]" />
              {product.reviews_count != null && (
                <span className="text-[#8B8178]">
                  ({product.reviews_count} đánh giá)
                </span>
              )}
            </div>
          )}

          <p className="mt-4 text-sm leading-relaxed text-[#4A423A]">
            {product.description}
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-[#FAF8F5] p-4 text-sm">
            <div>
              <dt className="text-xs text-[#8B8178]">Tồn kho hiện tại</dt>
              <dd className="font-semibold text-[#262320]">
                {product.stock_qty > 0 ? `${product.stock_qty} sản phẩm` : "Tạm hết hàng"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#8B8178]">Kích thước</dt>
              <dd className="font-medium text-[#262320]">
                {product.dimensions || "Đang cập nhật"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#8B8178]">Tông màu</dt>
              <dd className="font-medium text-[#262320]">
                {product.color_name || "Đang cập nhật"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#8B8178]">Chất liệu</dt>
              <dd className="font-medium text-[#262320]">
                {product.material_name || "Đang cập nhật"}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            {product.external_url && (
              <a
                href={product.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#262320] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3B3631]"
              >
                Đến nơi bán ({product.source_name || "Tham khảo"})
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
            <Link
              to="/advisor"
              className="inline-flex items-center gap-2 rounded-xl border border-[#DDD6CA] px-5 py-3 text-sm font-semibold text-[#262320] transition hover:border-[#5C6F5B]"
            >
              Nhờ AI phối thử sản phẩm này
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
