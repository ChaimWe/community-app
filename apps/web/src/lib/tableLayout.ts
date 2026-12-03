export interface TableLayoutItem {
  name: string;
  capacity: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

export interface RoomBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const ROOM_SIZE = { width: 768, height: 1460 };

export const BIMAH: RoomBox = { x: 632, y: 570, width: 120, height: 230 };

export const TABLE_CELL = { width: 230, height: 180, gap: 20, margin: 20, columns: 3 };

const POSITION_KEYS = ["x", "y", "width", "height"] as const;

function parsePosition(row: Record<string, unknown>, name: string) {
  const present = POSITION_KEYS.filter((key) => row[key] !== undefined && row[key] !== null);
  if (present.length === 0) return {};
  if (present.length !== POSITION_KEYS.length) throw new Error(`Table "${name}" needs x, y, width and height together`);
  return Object.fromEntries(POSITION_KEYS.map((key) => [key, Number(row[key])]));
}

export function parseTableLayout(text: string): TableLayoutItem[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("The file is not valid JSON");
  }
  const rows = Array.isArray(data) ? data : (data as { tables?: unknown })?.tables;
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Expected a non-empty "tables" list');
  }
  return rows.map((row, index) => {
    const name = typeof row?.name === "string" ? row.name.trim() : "";
    const capacity = Number(row?.capacity);
    if (!name) throw new Error(`Table ${index + 1} has no name`);
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error(`Table "${name}" needs a whole number of seats`);
    return { name, capacity, ...parsePosition(row, name) };
  });
}

export function placeTables(tables: TableLayoutItem[]): Array<TableLayoutItem & RoomBox> {
  const { width, height, gap, margin, columns } = TABLE_CELL;
  return tables.map((table, index) => ({
    ...table,
    x: table.x ?? margin + (index % columns) * (width + gap),
    y: table.y ?? margin + Math.floor(index / columns) * (height + gap),
    width: table.width ?? width,
    height: table.height ?? height,
  }));
}

export function toFileSlug(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, "-") || "event";
}

export function downloadTableLayout(eventName: string, tables: TableLayoutItem[]) {
  const blob = new Blob([JSON.stringify({ tables }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${toFileSlug(eventName)}-tables.json`;
  link.click();
  URL.revokeObjectURL(url);
}
