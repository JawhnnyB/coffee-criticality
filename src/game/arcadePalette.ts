/**
 * Colours for the arcade playfields. Only the screens table in docs/STYLE-RULES.md.
 * Good is green. Bad is red. Heat runs green, blue, purple, red.
 */
export const ARC = {
  ground: "#100c14",
  grid: "#1d1724",
  outline: "#8d8594",
  light: "#e2dacd",
  green: "#1eff46",
  blue: "#245cff",
  pipe: "#3f6dff",
  purple: "#a032ff",
  red: "#ff1e2d",
  pipeHot: "#e8283c",
  graphite: "#5b5560",
  graphiteMid: "#443d49",
  graphiteDeep: "#2b2630",
  steel: "#f6efe2",
  steelDim: "#b8b0a4",
} as const;

/**
 * Parlor paper. The hall is the world, not a screen.
 * Same colours as the hall had before this pass. Not a recolour.
 */
export const HALL = {
  veil: "#2a1c14",
  gold: "#c9a227",
  cream: "#f3e6d0",
  creamDim: "#dcc8aa",
  mute: "#b5a48c",
  cardBorder: "#c4783a",
  cardBorderHot: "#8a4820",
  ink: "#2a2218",
  inkDim: "#6a4a32",
} as const;

/** A table colour at an alpha, so a flash is not a loose colour code in a game. */
export function arcFade(hex: string, a: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${a})`;
}

/** Text that sits on moving things gets a solid ground strip, then the letters. */
export function arcStrip(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size: number,
) {
  ctx.font = `${size}px "Pixelify Sans", monospace`;
  const w = Math.ceil(ctx.measureText(text).width);
  ctx.fillStyle = ARC.ground;
  ctx.fillRect(x - 2, y - size, Math.max(4, w + 4), size + 3);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
