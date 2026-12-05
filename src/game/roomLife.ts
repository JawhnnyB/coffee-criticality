/**
 * Moving touches for the rooms, drawn the same way as the café's clock and steam.
 * Reduced motion holds a single frame. Nothing here is collision.
 */
type Pen = CanvasRenderingContext2D;

function px(g: Pen, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

/** Board A lamps blink. A slip of paper feeds out of the console. */
export function drawControlLife(g: Pen, t: number, still: boolean) {
  const phase = still ? 0 : Math.floor(t * 2) % 2;
  const rows = [12, 22, 32];
  for (let row = 0; row < rows.length; row++) {
    for (let i = 0; i < 16; i++) {
      if ((i + row + phase) % 3 === 0) continue;
      const on = still ? (i + row) % 2 === 0 : (i + phase) % 2 === 0;
      px(g, 64 + 6 + i * 5, 80 + rows[row], on ? "#8cb094" : "#3d5c44", 4, 4);
      px(g, 64 + 6 + i * 5, 80 + rows[row], on ? "#dcc8aa" : "#2a221b", 4, 1);
    }
  }
  const feed = still ? 8 : 3 + Math.floor((t * 1.4) % 12);
  px(g, 272, 108, "#3b2318", feed + 2, 10);
  px(g, 273, 109, "#f3e6d0", feed, 8);
  px(g, 274, 111, "#8a6242", Math.max(2, feed - 4), 1);
}
