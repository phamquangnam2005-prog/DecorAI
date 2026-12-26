import { useEffect, useState } from "react";
import { ImagePlus, Layers, Send, Sparkles, X } from "lucide-react";
import {
  analyzeRoom,
  fetchTaxonomy,
  formatCurrencyVnd,
  sendAdvisorChat,
} from "../lib/api";
import type {
  RecommendationCardItem,
  RoomAnalysisResponse,
  TaxonomyResponse,
} from "../types";
import { RecommendationCard } from "../components/RecommendationCard";
import { RoomPinOverlay } from "../components/RoomPinOverlay";

export function AdvisorPage() {
  const [taxonomy, setTaxonomy] = useState<TaxonomyResponse | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [roomType, setRoomType] = useState("phong_khach");
  const [preferredStyle, setPreferredStyle] = useState("japandi");
  const [areaM2, setAreaM2] = useState("16");
  const [budget, setBudget] = useState("3000000");
  const [goalNote, setGoalNote] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<RoomAnalysisResponse | null>(null);
  const [activeZone, setActiveZone] = useState<number | null>(null);

  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [introText, setIntroText] = useState("");
  const [cards, setCards] = useState<RecommendationCardItem[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [moodboard, setMoodboard] = useState<RecommendationCardItem[]>([]);

  useEffect(() => {
    fetchTaxonomy().then(setTaxonomy).catch(() => {});
  }, []);

  const handleFileChange = (f: File | null) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(f);
    setPreviewUrl(f ? URL.createObjectURL(f) : null);
    setAnalysis(null);
    setActiveZone(null);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Vui lòng chọn 1 ảnh căn phòng trước khi gửi phân tích.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("image", file);
      fd.append("room_type", roomType);
      if (preferredStyle) fd.append("preferred_style", preferredStyle);
      if (areaM2) fd.append("area_m2", areaM2);
      if (budget) fd.append("budget", budget);
      if (goalNote) fd.append("goal_note", goalNote);

      const res = await analyzeRoom(fd);
      setAnalysis(res);
      setIntroText(res.intro);
      setCards(res.recommendations);
      setSuggestions(res.follow_up_suggestions);
      setActiveZone(res.zones[0]?.zone_number ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể phân tích ảnh.");
    } finally {
      setLoading(false);
    }
  };

  const handleChat = async (customText?: string) => {
    const text = (customText ?? chatInput).trim();
    if (!text) return;
    setChatLoading(true);
    setError(null);
    try {
      const res = await sendAdvisorChat({
        message: text,
        room_type: roomType,
        preferred_style: preferredStyle || undefined,
        max_budget: budget ? Number(budget) : undefined,
        zone_number: activeZone ?? undefined,
      });
      setIntroText(res.intro);
      setCards(res.items);
      setSuggestions(res.follow_up_suggestions);
      setChatInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể gửi câu hỏi.");
    } finally {
      setChatLoading(false);
    }
  };

  const toggleMoodboard = (item: RecommendationCardItem) => {
    setMoodboard((prev) => {
      const exists = prev.some((i) => i.product_id === item.product_id);
      if (exists) return prev.filter((i) => i.product_id !== item.product_id);
      return [...prev, item];
    });
  };

  const visibleCards =
    activeZone != null && analysis
      ? cards.filter((c) => c.zone_number === activeZone || c.zone_number == null)
      : cards;

  const totalMoodboard = moodboard.reduce((sum, i) => sum + i.price, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#262320]">
            <Sparkles className="h-6 w-6 text-[#B86B4B]" />
            Trợ lý AI Tư vấn &amp; Thiết kế Không gian
          </h1>
          <p className="mt-1 text-sm text-[#6E655D]">
            Tải ảnh phòng để AI đánh dấu vị trí đặt đồ ① ② ③, gợi ý sản phẩm
            còn hàng và tích chọn vào Moodboard dự tính ngân sách.
          </p>
        </div>
        {analysis && (
          <span
            className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
              analysis.mode === "live_ai"
                ? "bg-[#E6EFE6] text-[#355034]"
                : "bg-[#F5E9DC] text-[#8A4F2B]"
            }`}
          >
            {analysis.mode === "live_ai" ? "Gemini Live AI" : "Chế độ Demo JSON"}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* CỘT TRÁI: Ảnh phòng + Pin ①②③ + Form nhu cầu */}
        <section className="space-y-4 lg:col-span-5">
          {previewUrl && analysis && analysis.image_quality === "ok" ? (
            <RoomPinOverlay
              imageUrl={previewUrl}
              zones={analysis.zones}
              activeZone={activeZone}
              onSelectZone={(z) => setActiveZone(z === activeZone ? null : z)}
            />
          ) : (
            <label className="flex min-h-[260px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#D6CEC2] bg-white p-6 text-center transition hover:border-[#5C6F5B]">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="max-h-72 rounded-xl object-contain"
                />
              ) : (
                <>
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2EDE5] text-[#5C6F5B]">
                    <ImagePlus className="h-6 w-6" />
                  </div>
                  <div className="text-sm font-semibold text-[#262320]">
                    Tải ảnh căn phòng của bạn
                  </div>
                  <div className="mt-1 text-xs text-[#7A7168]">
                    Hỗ trợ JPG, PNG, WebP (tối đa 8 MB)
                  </div>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              />
            </label>
          )}

          {analysis && analysis.image_quality === "ok" && (
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 text-sm shadow-sm">
              <div className="font-semibold text-[#262320]">
                Nhận định nhanh về phòng
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#574F47]">
                {analysis.overall_summary}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs text-[#7A7168]">Bảng màu:</span>
                {analysis.dominant_colors.map((hex) => (
                  <span
                    key={hex}
                    title={hex}
                    className="h-5 w-5 rounded-full border border-[#DDD6CA]"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              {analysis.zones.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveZone(null)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      activeZone === null
                        ? "bg-[#262320] text-white"
                        : "bg-[#F2EDE5] text-[#574F47]"
                    }`}
                  >
                    Tất cả
                  </button>
                  {analysis.zones.map((z) => (
                    <button
                      key={z.zone_number}
                      type="button"
                      onClick={() => setActiveZone(z.zone_number)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        activeZone === z.zone_number
                          ? "bg-[#B86B4B] text-white"
                          : "bg-[#F2EDE5] text-[#574F47]"
                      }`}
                    >
                      {"①②③④"[z.zone_number - 1] ?? z.zone_number}{" "}
                      {z.position_label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <form
            onSubmit={handleAnalyze}
            className="space-y-3 rounded-2xl border border-[#E6E0D6] bg-white p-4 shadow-sm"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#574F47]">
                  Loại phòng
                </label>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
                >
                  {(taxonomy?.room_types ?? [
                    { slug: "phong_khach", name: "Phòng khách" },
                    { slug: "phong_ngu", name: "Phòng ngủ" },
                    { slug: "bep", name: "Bếp / Phòng ăn" },
                    { slug: "goc_lam_viec", name: "Góc làm việc" },
                  ]).map((r) => (
                    <option key={r.slug} value={r.slug}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#574F47]">
                  Phong cách ưu tiên
                </label>
                <select
                  value={preferredStyle}
                  onChange={(e) => setPreferredStyle(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
                >
                  {(taxonomy?.styles ?? [
                    { slug: "japandi", name: "Japandi" },
                    { slug: "minimalist", name: "Tối giản" },
                    { slug: "scandinavian", name: "Scandinavian" },
                  ]).map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#574F47]">
                  Diện tích (m²)
                </label>
                <input
                  type="number"
                  min="1"
                  value={areaM2}
                  onChange={(e) => setAreaM2(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#574F47]">
                  Ngân sách (VNĐ)
                </label>
                <input
                  type="number"
                  min="0"
                  step="100000"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Mong muốn thêm
              </label>
              <input
                type="text"
                value={goalNote}
                onChange={(e) => setGoalNote(e.target.value)}
                placeholder="VD: muốn góc sofa ấm áp hơn, dễ vệ sinh..."
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5C6F5B] py-2.5 text-sm font-semibold text-white transition hover:bg-[#495B48] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? "Đang phân tích ảnh phòng..." : "Phân tích ảnh & Gợi ý"}
            </button>
          </form>
        </section>

        {/* CỘT PHẢI: Kết quả tư vấn dạng thẻ (pattern Gemini) + Chat + Moodboard */}
        <section className="flex flex-col gap-4 lg:col-span-7">
          {error && (
            <div className="rounded-2xl border border-[#E7C2B5] bg-[#FDF2EE] p-3.5 text-sm text-[#8F3D23]">
              {error}
            </div>
          )}

          {analysis && analysis.image_quality !== "ok" && (
            <div className="rounded-2xl border border-[#F0D6A7] bg-[#FFF8EB] p-4 text-sm text-[#7D520A]">
              {analysis.quality_message}
            </div>
          )}

          {moodboard.length > 0 && (
            <div className="rounded-2xl border border-[#5C6F5B]/40 bg-[#EFF4EE] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#2E422D]">
                  <Layers className="h-4 w-4" />
                  Moodboard đang chọn ({moodboard.length} món)
                </div>
                <div className="text-sm font-bold text-[#2E422D]">
                  Tổng: {formatCurrencyVnd(totalMoodboard)}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {moodboard.map((m) => (
                  <span
                    key={m.product_id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs text-[#262320] shadow-xs"
                  >
                    {m.title}
                    <button
                      type="button"
                      onClick={() => toggleMoodboard(m)}
                      className="text-[#8B8178] hover:text-[#B86B4B]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex-1 space-y-5 rounded-2xl border border-[#E6E0D6] bg-[#FCFBF9] p-4 sm:p-5">
            {introText ? (
              <div className="flex flex-wrap items-center gap-2 text-sm text-[#262320]">
                <p>{introText}</p>
                {analysis?.source_badge && (
                  <span className="rounded-full bg-[#EFEAE2] px-2.5 py-0.5 text-[11px] font-medium text-[#574F47]">
                    {analysis.source_badge}
                  </span>
                )}
              </div>
            ) : (
              <div className="py-12 text-center text-sm text-[#7A7168]">
                Hãy tải ảnh phòng ở cột trái và bấm{" "}
                <strong>“Phân tích ảnh &amp; Gợi ý”</strong> — hoặc đặt câu hỏi
                nhanh ở khung chat bên dưới.
              </div>
            )}

            <div className="space-y-6">
              {(visibleCards.length > 0 ? visibleCards : cards).map((item) => (
                <RecommendationCard
                  key={`${item.product_id}-${item.zone_number ?? 0}`}
                  item={item}
                  selected={moodboard.some((m) => m.product_id === item.product_id)}
                  onToggleSelect={toggleMoodboard}
                />
              ))}
            </div>

            {suggestions.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleChat(s)}
                    className="rounded-full border border-[#DDD6CA] bg-white px-3 py-1.5 text-xs font-medium text-[#574F47] transition hover:border-[#5C6F5B] hover:text-[#5C6F5B]"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Khung chat tinh chỉnh */}
          <div className="flex gap-2 rounded-2xl border border-[#E6E0D6] bg-white p-2 shadow-sm">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleChat();
                }
              }}
              placeholder="Hỏi tinh chỉnh... VD: Đổi đèn sang mẫu dưới 1 triệu"
              className="flex-1 bg-transparent px-3 py-2 text-sm outline-none"
            />
            <button
              type="button"
              onClick={() => handleChat()}
              disabled={chatLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#262320] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#3B3631] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              Gửi
            </button>
          </div>
          <p className="px-1 text-[11px] text-[#8B8178]">
            Lưu ý: Giá và tình trạng còn hàng trên liên kết ngoài có thể thay đổi
            tại trang bán. Dữ liệu thẻ sản phẩm luôn được lấy trực tiếp từ hệ
            thống.
          </p>
        </section>
      </div>
    </div>
  );
}
