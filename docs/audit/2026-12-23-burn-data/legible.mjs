const read = () => {
  const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  // The browser itself turns any colour syntax (oklab, color-mix) into pixels.
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const memo = new Map();
  const rgba = (s) => {
    if (!memo.has(s)) {
      g.clearRect(0, 0, 1, 1);
      g.fillStyle = "#000";
      g.fillStyle = s;
      g.fillRect(0, 0, 1, 1);
      const d = g.getImageData(0, 0, 1, 1).data;
      memo.set(s, [d[0], d[1], d[2], d[3] / 255]);
    }
    return memo.get(s);
  };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  const ground = (el) => {
    const stack = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      const c = rgba(cs.backgroundColor);
      if (cs.backgroundImage !== "none" || cs.borderImageSource !== "none") return null;
      if (c[3] > 0) stack.push(c);
      if (c[3] > 0.99) break;
    }
    if (!stack.length || stack[stack.length - 1][3] < 0.99) return null;
    let base = stack.pop().slice(0, 3);
    while (stack.length) base = over(stack.pop(), base);
    return base;
  };
  const out = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    const text = (n.textContent || "").replace(/\s+/g, " ").trim();
    const el = n.parentElement;
    if (!text || !el || !/[\p{L}\p{N}]/u.test(text) || el.closest("script,style,[hidden],.sr-only")) continue;
    const cs = getComputedStyle(el);
    const px = parseFloat(cs.fontSize);
    if (cs.visibility === "hidden" || px === 0) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    const b = r.getBoundingClientRect();
    if (b.width < 1 || b.height < 1 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue;
    // Only what is really on top: another window may cover it.
    const cx = Math.min(innerWidth - 1, Math.max(0, b.left + Math.min(b.width / 2, 20)));
    const cy = Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2));
    const top = document.elementFromPoint(cx, cy);
    // (A click-through panel can never be "on top" to the browser, so it is always read.)
    if (cs.pointerEvents !== "none" && top && !(el === top || el.contains(top) || top.contains(el))) continue;
    // SVG text is scaled by its viewBox, so measure it as drawn.
    const m = el instanceof SVGGraphicsElement ? el.getScreenCTM() : null;
    const size = m ? px * Math.hypot(m.a, m.b) : px;
    const face = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim();
    let alpha = 1;
    for (let e = el; e; e = e.parentElement) alpha *= Number(getComputedStyle(e).opacity);
    if (alpha < 0.05) continue;
    // Drawn text stands on drawn shapes, which only the picture knows.
    const bg = m || el.closest(".schematic-label") ? null : ground(el);
    const paint = rgba(m ? cs.fill : cs.color);
    const why = [];
    if (size < (face === "CCPixel3x5" ? 9.5 : 12.9)) why.push(`size ${size.toFixed(1)}`);
    if (bg && !el.closest(":disabled")) {
      const fg = over([paint[0], paint[1], paint[2], paint[3] * alpha], bg);
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      const c = (hi + 0.05) / (lo + 0.05);
      if (c < 4.5) why.push(`contrast ${c.toFixed(1)}`);
    }
    for (let e = el, k = 0; e && k < 3; e = e.parentElement, k++) {
      const s = getComputedStyle(e);
      if (/hidden|clip/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 2 && b.right > e.getBoundingClientRect().right + 2) { why.push("cut sideways"); break; }
      if (/hidden|clip/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2 && b.bottom > e.getBoundingClientRect().bottom + 2) { why.push("cut below"); break; }
    }
    // Over a picture or a gradient the ground is not one colour: hand the box back, to be read off a photo of the page.
    const box = bg || el.closest(":disabled") ? null : { x: b.left, y: b.top, w: b.width, h: b.height, fg: paint.slice(0, 3), a: paint[3] * alpha };
    if (why.length || box) out.push({ why: why.join(", "), face, text: text.slice(0, 60), in: el.closest("[data-testid]")?.getAttribute("data-testid") ?? "", box });
  }
  return out;
};

/** Text over pictures: photograph the page and take the commonest colour in each box as the ground. */
export const settle = async (page) => {
  const rows = await page.evaluate(read);
  if (!rows.some((r) => r.box)) return rows;
  const shot = (await page.screenshot()).toString("base64");
  const ratio = await page.evaluate(
    async ([src, boxes]) => {
      const im = new Image();
      im.src = `data:image/png;base64,${src}`;
      await im.decode();
      const cv = document.createElement("canvas");
      cv.width = im.width;
      cv.height = im.height;
      const g = cv.getContext("2d", { willReadFrequently: true });
      g.drawImage(im, 0, 0);
      const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
      return boxes.map((b) => {
        const x = Math.max(0, Math.floor(b.x)), y = Math.max(0, Math.floor(b.y));
        const w = Math.min(im.width - x, Math.ceil(b.w)), h = Math.min(im.height - y, Math.ceil(b.h));
        if (w < 1 || h < 1) return 99;
        const d = g.getImageData(x, y, w, h).data;
        const n = new Map();
        for (let i = 0; i < d.length; i += 4) {
          const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
          n.set(k, (n.get(k) ?? 0) + 1);
        }
        const k = [...n].sort((p, q) => q[1] - p[1])[0][0];
        const bg = [((k >> 8) & 15) * 16 + 8, ((k >> 4) & 15) * 16 + 8, (k & 15) * 16 + 8];
        const fg = b.fg.map((c, i) => c * b.a + bg[i] * (1 - b.a));
        const [hi, lo] = [lum(fg), lum(bg)].sort((p, q) => q - p);
        return (hi + 0.05) / (lo + 0.05);
      });
    },
    [shot, rows.filter((r) => r.box).map((r) => r.box)],
  );
  let i = 0;
  for (const r of rows) if (r.box && ratio[i++] < 4.3) r.why = [r.why, `contrast ${ratio[i - 1].toFixed(1)}`].filter(Boolean).join(", ");
  return rows.filter((r) => r.why);
};

