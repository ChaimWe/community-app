import { DownloadOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useRef } from "react";
import { BIMAH, placeTables, ROOM_SIZE, TableLayoutItem, toFileSlug } from "../../lib/tableLayout";

const EXPORT_SCALE = 2;

function tableNumber(name: string) {
  return name.match(/\d+/)?.[0] ?? name;
}

function exportSvgAsPng(svg: SVGSVGElement, fileName: string) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", String(ROOM_SIZE.width * EXPORT_SCALE));
  clone.setAttribute("height", String(ROOM_SIZE.height * EXPORT_SCALE));
  const svgBlob = new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = ROOM_SIZE.width * EXPORT_SCALE;
    canvas.height = ROOM_SIZE.height * EXPORT_SCALE;
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(svgUrl);
    canvas.toBlob((png) => {
      if (!png) return;
      const url = URL.createObjectURL(png);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };
  image.src = svgUrl;
}

export function RoomMap({ tables, eventName }: { tables: TableLayoutItem[]; eventName: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const placed = placeTables(tables);

  return (
    <div className="room-map">
      <Button
        size="small"
        icon={<DownloadOutlined />}
        onClick={() => svgRef.current && exportSvgAsPng(svgRef.current, `${toFileSlug(eventName)}-room-map.png`)}
      >
        Download map (PNG)
      </Button>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${ROOM_SIZE.width} ${ROOM_SIZE.height}`}
        xmlns="http://www.w3.org/2000/svg"
        className="room-map-svg"
        role="img"
        aria-label="Room map with tables"
      >
        <rect x={0} y={0} width={ROOM_SIZE.width} height={ROOM_SIZE.height} fill="#ffffff" />
        <rect
          x={BIMAH.x}
          y={BIMAH.y}
          width={BIMAH.width}
          height={BIMAH.height}
          fill="#e8e2d6"
          stroke="#3b342c"
          strokeWidth={4}
        />
        <text
          x={BIMAH.x + BIMAH.width / 2}
          y={BIMAH.y + BIMAH.height / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={36}
          fontFamily="Arial, sans-serif"
          fontWeight="bold"
          fill="#3b342c"
        >
          בימה
        </text>
        {placed.map((table) => (
          <g key={table.name}>
            <rect
              x={table.x}
              y={table.y}
              width={table.width}
              height={table.height}
              fill="#fdfbf7"
              stroke="#0f6e64"
              strokeWidth={3}
            />
            <text x={table.x + 12} y={table.y + 34} fontSize={28} fontFamily="Arial, sans-serif" fontWeight="bold" fill="#0f6e64">
              #{tableNumber(table.name)}
            </text>
            <text
              x={table.x + table.width / 2}
              y={table.y + table.height / 2 + 12}
              textAnchor="middle"
              fontSize={24}
              fontFamily="Arial, sans-serif"
              fill="#3b342c"
            >
              {table.capacity} seats
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
