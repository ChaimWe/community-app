import { DownloadOutlined } from "@ant-design/icons";
import { Button, message } from "antd";
import { useRef } from "react";
import { SeatingPlan, SeatingTable } from "../../api/types";
import { asId } from "../../lib/labels";
import { BIMAH, placeTables, ROOM_SIZE, TableLayoutItem, toFileSlug } from "../../lib/tableLayout";

const EXPORT_SCALE = 2;
const HEADER_HEIGHT = 46;
const NAME_LINE_HEIGHT = 13;
const NAME_MAX_CHARS = 18;

function tableNumber(name: string) {
  return name.match(/\d+/)?.[0] ?? name;
}

function truncate(text: string) {
  return text.length > NAME_MAX_CHARS ? `${text.slice(0, NAME_MAX_CHARS - 1)}…` : text;
}

function seatedNames(table: SeatingTable | undefined, people: Map<string, string>) {
  if (!table) return [];
  return [...(table.memberIds || []), ...(table.guestIds || [])].map((id) => people.get(asId(id)) || "Unknown");
}

function exportSvgAsPng(svg: SVGSVGElement, fileName: string, onError: () => void) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(ROOM_SIZE.width * EXPORT_SCALE));
  clone.setAttribute("height", String(ROOM_SIZE.height * EXPORT_SCALE));
  const svgSource = new XMLSerializer().serializeToString(clone);
  const image = new Image();
  image.onerror = onError;
  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = ROOM_SIZE.width * EXPORT_SCALE;
    canvas.height = ROOM_SIZE.height * EXPORT_SCALE;
    const context = canvas.getContext("2d");
    if (!context) return onError();
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgSource)}`;
}

export function RoomMap({
  tables,
  eventName,
  plan,
  people,
}: {
  tables: TableLayoutItem[];
  eventName: string;
  plan?: SeatingPlan;
  people: Map<string, string>;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const placed = placeTables(tables);
  const seatingByName = new Map((plan?.tables || []).map((table) => [table.name, table]));

  return (
    <div className="room-map">
      <Button
        size="small"
        icon={<DownloadOutlined />}
        onClick={() =>
          svgRef.current &&
          exportSvgAsPng(svgRef.current, `${toFileSlug(eventName)}-room-map.png`, () =>
            message.error("Could not create the PNG. Try again or use a different browser."),
          )
        }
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
        {placed.map((table) => {
          const names = seatedNames(seatingByName.get(table.name), people);
          return (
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
              <text x={table.x + 12} y={table.y + 30} fontSize={24} fontFamily="Arial, sans-serif" fontWeight="bold" fill="#0f6e64">
                #{tableNumber(table.name)}
              </text>
              <text
                x={table.x + table.width - 12}
                y={table.y + 30}
                textAnchor="end"
                fontSize={20}
                fontFamily="Arial, sans-serif"
                fill="#3b342c"
              >
                {table.capacity} seats
              </text>
              {names.map((name, index) => (
                <text
                  key={`${name}-${index}`}
                  x={table.x + 12 + (index % 2) * (table.width / 2)}
                  y={table.y + HEADER_HEIGHT + Math.floor(index / 2) * NAME_LINE_HEIGHT}
                  fontSize={11}
                  fontFamily="Arial, sans-serif"
                  fill="#3b342c"
                >
                  {truncate(name)}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
