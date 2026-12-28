import { useState } from "react";
import { X } from "lucide-react";
import { createInventoryTx } from "../lib/api";
import type { Product } from "../types";

interface Props {
  products: Product[];
  initialSku?: string;
  onClose: () => void;
  onSaved: () => void;
}

export function InventoryModal({ products, initialSku, onClose, onSaved }: Props) {
  const [sku, setSku] = useState(initialSku || products[0]?.sku || "");
  const [txType, setTxType] = useState<"IN" | "OUT" | "ADJUST">("IN");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedProduct = products.find((p) => p.sku === sku);
  const qtyNum = Number(quantity) || 0;
  const currentStock = selectedProduct?.stock_qty ?? 0;
  const previewStock =
    txType === "IN"
      ? currentStock + qtyNum
      : txType === "OUT"
      ? currentStock - qtyNum
      : qtyNum;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createInventoryTx({
        sku,
        tx_type: txType,
        quantity: qtyNum,
        note: note.trim() || undefined,
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể ghi phiếu kho.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-3xl border border-[#E6E0D6] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#EFEAE2] px-6 py-4">
          <h2 className="text-lg font-bold text-[#262320]">
            Lập phiếu Nhập / Xuất / Kiểm kê
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#7A7168] hover:bg-[#F2EDE5]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-xl border border-[#E7C2B5] bg-[#FDF2EE] px-3.5 py-2.5 text-xs text-[#8F3D23]">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#574F47]">
              Sản phẩm (SKU)
            </label>
            <select
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
            >
              {products.map((p) => (
                <option key={p.sku} value={p.sku}>
                  {p.sku} — {p.name} (tồn: {p.stock_qty})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: "IN", label: "Nhập kho" },
                { value: "OUT", label: "Xuất kho" },
                { value: "ADJUST", label: "Kiểm kê" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTxType(opt.value)}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  txType === opt.value
                    ? opt.value === "IN"
                      ? "bg-[#5C6F5B] text-white"
                      : opt.value === "OUT"
                      ? "bg-[#B84A39] text-white"
                      : "bg-[#262320] text-white"
                    : "bg-[#F2EDE5] text-[#574F47]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#574F47]">
              {txType === "ADJUST"
                ? "Số lượng thực tế sau kiểm kê"
                : "Số lượng nhập / xuất"}
            </label>
            <input
              type="number"
              required
              min={txType === "ADJUST" ? "0" : "1"}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#FAF8F5] px-3.5 py-2.5 text-xs">
            <span className="text-[#6E655D]">
              Tồn hiện tại: <strong>{currentStock}</strong>
            </span>
            <span
              className={`font-semibold ${
                previewStock < 0 ? "text-[#A23B2B]" : "text-[#355034]"
              }`}
            >
              Sau phiếu: {previewStock}
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#574F47]">
              Ghi chú
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Nhập lô mới từ xưởng / Kiểm kê cuối tháng..."
              className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
          </div>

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
              disabled={saving || previewStock < 0 || !sku}
              className="rounded-xl bg-[#262320] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#3B3631] disabled:opacity-50"
            >
              {saving ? "Đang ghi..." : "Xác nhận phiếu"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
