/**
 * The plant's own displays are dark screens in the 3D core's colours; the world around them stays warm pixel art
 * (docs/STYLE-RULES.md). The cutaway painter still speaks the locked palette. This map turns that into screen colours at
 * the last step. tools/artkit/dark_screens.py reads this same list for the still pictures, so the two always match.
 * Heat runs blue, violet, purple, red, hottest red, as on the core.
 */
export const SCREEN: Record<string, string> = {
  "#f3e6d0": "#100c14", // paper
  "#dcc8aa": "#1d1724", // grid
  "#1a1410": "#8d8594", // outline
  "#6a9aaa": "#3f6dff", // coldest
  "#b5a48c": "#7a52ff",
  "#c9a227": "#a032ff",
  "#c4783a": "#e8283c",
  "#e8a860": "#ff5a4a", // hottest
  "#e8c450": "#c98aff",
  "#785018": "#4a1a80",
  "#8a4820": "#8e1a30",
  "#6a4a32": "#5b5560", // graphite
  "#4a3424": "#443d49",
  "#3a2818": "#2b2630",
  "#8a7864": "#6a6472",
};

type Pen = { fillStyle: CanvasRenderingContext2D["fillStyle"]; imageSmoothingEnabled: boolean; fillRect: (x: number, y: number, w: number, h: number) => void };

/** A pen for paintCutaway that lays down screen colours instead of paper ones. */
export function screenPen(g: Pen): CanvasRenderingContext2D {
  return {
    set fillStyle(v: string) {
      g.fillStyle = SCREEN[v] ?? v;
    },
    set imageSmoothingEnabled(v: boolean) {
      g.imageSmoothingEnabled = v;
    },
    fillRect: (x: number, y: number, w: number, h: number) => g.fillRect(x, y, w, h),
  } as unknown as CanvasRenderingContext2D;
}
