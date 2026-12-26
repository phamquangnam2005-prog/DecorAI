import type { RoomZone } from "../types";

interface Props {
  imageUrl: string;
  zones: RoomZone[];
  activeZone: number | null;
  onSelectZone: (zoneNumber: number) => void;
}

export function RoomPinOverlay({
  imageUrl,
  zones,
  activeZone,
  onSelectZone,
}: Props) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E6E0D6] bg-[#EFEAE2]">
      <img
        src={imageUrl}
        alt="Ảnh phòng cần tư vấn"
        className="max-h-[520px] w-full object-contain"
      />
      {zones.map((zone) => {
        if (!zone.bbox || zone.bbox.length !== 4) return null;
        const [ymin, xmin, ymax, xmax] = zone.bbox;
        const topPct = ((ymin + ymax) / 2) / 10;
        const leftPct = ((xmin + xmax) / 2) / 10;
        const isActive = activeZone === zone.zone_number;

        return (
          <button
            key={zone.zone_number}
            type="button"
            onClick={() => onSelectZone(zone.zone_number)}
            style={{ top: `${topPct}%`, left: `${leftPct}%` }}
            className={`group absolute -translate-x-1/2 -translate-y-1/2 transition ${
              isActive ? "z-20 scale-110" : "z-10 hover:scale-105"
            }`}
            title={zone.position_label}
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-bold shadow-lg ${
                isActive
                  ? "border-white bg-[#B86B4B] text-white"
                  : "border-white bg-[#262320]/90 text-white"
              }`}
            >
              {zone.zone_number}
            </span>
          </button>
        );
      })}
    </div>
  );
}
