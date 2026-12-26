import { Check, ExternalLink, Star } from "lucide-react";
import { Link } from "react-router-dom";
import type { RecommendationCardItem } from "../types";

interface Props {
  item: RecommendationCardItem;
  selected: boolean;
  onToggleSelect: (item: RecommendationCardItem) => void;
}

function renderBoldMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-[#262320]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function RecommendationCard({ item, selected, onToggleSelect }: Props) {
  return (
    <article className="space-y-2.5">
      {/* Thẻ sản phẩm theo pattern Gemini Shopping: ảnh vuông + checkbox + thông tin thật */}
      <div
        className={`flex gap-4 rounded-2xl border bg-white p-3.5 shadow-sm transition ${
          selected
            ? "border-[#5C6F5B] ring-2 ring-[#5C6F5B]/20"
            : "border-[#E6E0D6] hover:border-[#C9BFAF]"
        }`}
      >
        <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-[#F4F1EB] sm:h-32 sm:w-32">
          <img
            src={item.thumbnail}
            alt={item.title}
            className="h-full w-full object-cover"
          />
          {item.zone_number && (
            <span className="absolute bottom-2 left-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#262320]/90 text-xs font-bold text-white shadow">
              {item.zone_number}
            </span>
          )}
          <button
            type="button"
            onClick={() => onToggleSelect(item)}
            title={selected ? "Bỏ khỏi Moodboard" : "Chọn vào Moodboard"}
            className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-md border transition ${
              selected
                ? "border-[#5C6F5B] bg-[#5C6F5B] text-white"
                : "border-[#C8BFB2] bg-white/95 text-transparent hover:border-[#5C6F5B]"
            }`}
          >
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </button>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <Link
              to={item.detail_url}
              className="line-clamp-2 text-[15px] font-semibold leading-snug text-[#262320] hover:text-[#5C6F5B] hover:underline"
            >
              {item.title}
            </Link>
            <div className="mt-1 text-base font-bold text-[#B86B4B]">
              {item.price_display}
            </div>
            {item.source_name && (
              <div className="mt-0.5 text-xs text-[#6E655D]">
                {item.source_name}
              </div>
            )}

            {/* Ẩn sao nếu dữ liệu null — không bao giờ bịa rating */}
            {item.rating != null ? (
              <div className="mt-1 flex items-center gap-1 text-xs font-medium text-[#4A423A]">
                <span>{item.rating.toFixed(1)}</span>
                <Star className="h-3.5 w-3.5 fill-[#D99B26] text-[#D99B26]" />
                {item.reviews_count != null && (
                  <span className="text-[#8B8178]">
                    ({item.reviews_count.toLocaleString("en-US")})
                  </span>
                )}
              </div>
            ) : (
              <div className="mt-1 flex flex-wrap gap-1">
                {item.style_tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#F2EDE5] px-2 py-0.5 text-[11px] font-medium text-[#574F47]"
                  >
                    {tag}
                  </span>
                ))}
                {item.dimensions && (
                  <span className="rounded-full bg-[#F2EDE5] px-2 py-0.5 text-[11px] text-[#6E655D]">
                    {item.dimensions}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <Link
              to={item.detail_url}
              className="rounded-lg bg-[#F2EDE5] px-3 py-1.5 text-xs font-semibold text-[#262320] transition hover:bg-[#E5DED2]"
            >
              Xem chi tiết
            </Link>
            {item.external_url && (
              <a
                href={item.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[#D8CFC2] px-3 py-1.5 text-xs font-medium text-[#574F47] transition hover:border-[#5C6F5B] hover:text-[#5C6F5B]"
              >
                Đến nơi bán
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Đoạn AI giải thích cá nhân hóa ngay dưới từng thẻ */}
      <p className="px-1 text-sm leading-relaxed text-[#4A423A]">
        {renderBoldMarkdown(item.reason)}
      </p>
    </article>
  );
}
