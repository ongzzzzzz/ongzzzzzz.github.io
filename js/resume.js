/**
 * resume page: render the LaTeX-compiled PDF with pdf.js, then shatter it.
 *
 * to update the resume: compile your .tex, drop the PDF into /files/ with the
 * same name (cv_professional.pdf / cv_academic.pdf). that's it.
 *
 * how it works
 *  1. pdf.js draws each page onto a canvas (pixel-identical to the PDF).
 *  2. getTextContent() gives a box per text run; inside each box we look for
 *     runs of empty pixel columns to find the gaps between words.
 *  3. each word's pixels are cut out into their own little <canvas> ("shard").
 *     whatever ink is left (rules, bullets, odd glyphs) is cut into small tiles.
 *     every pixel ends up in exactly one shard.
 *  4. at rest you see the crisp full page with an invisible text layer (so you
 *     can select text) and clickable links. on explode, the shards take over and
 *     explode.js does the physics.
 */

import * as pdfjs from "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs";
import { createExploder } from "./explode.js";

pdfjs.GlobalWorkerOptions.workerSrc =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";

// ----------------------------- config -----------------------------
const CVS = {
  professional: "../files/cv_professional.pdf",
  academic: "../files/cv_academic.pdf",
};
const DEFAULT_CV = "professional";
const PAGE_GAP = 24;     // css px between pages
const TILE = 12;         // css px, size of leftover-ink tiles
const ALPHA_MIN = 16;    // a pixel counts as ink above this alpha (0-255)
const WORD_GAP = 0.2;    // a blank gap wider than this × font size splits words

// ----------------------------- dom -----------------------------
const main = document.querySelector("main");
const stage = document.getElementById("resume-stage");
const pagesLayer = document.getElementById("resume-pages");
const shardLayer = document.getElementById("resume-shards");
const statusEl = document.getElementById("resume-status");
const toggleBtn = document.getElementById("toggle-btn");
const pdfLink = document.getElementById("pdf-link");
const choiceBtns = [...document.querySelectorAll(".cv-choice")];

const boom = createExploder(stage, {
  // let the words fly across the whole <main>, not just the paper
  bounds: () => {
    const s = stage.getBoundingClientRect(), m = main.getBoundingClientRect();
    return { left: m.left - s.left, right: m.right - s.left, bottom: stage.clientHeight };
  },
});

const docs = {};          // cv key -> pdf.js document promise
let atlasUrls = [];       // blob URLs of the shard atlases currently on screen
let currentCV = null;
let buildToken = 0;
let builtWidth = 0;
let staleLayout = false;  // window resized mid-explosion

// ----------------------------- build -----------------------------
async function build(key) {
  const token = ++buildToken;
  setStatus("loading…");
  toggleBtn.disabled = true;

  try {
    docs[key] ??= pdfjs.getDocument(CVS[key]).promise;
    const pdf = await docs[key];
    const cssWidth = stage.clientWidth;

    const pageEls = [], shards = [], urls = [];
    let top = 0;
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const res = await buildPage(page, cssWidth, top);
      urls.push(res.url);
      if (token !== buildToken) { urls.forEach((u) => URL.revokeObjectURL(u)); return; } // a newer build won
      pageEls.push(res.pageEl);
      shards.push(...res.shards);
      top += res.height + PAGE_GAP;
    }

    pagesLayer.replaceChildren(...pageEls);
    shardLayer.replaceChildren(...shards.map((s) => s.el));
    stage.style.height = `${top - PAGE_GAP}px`;
    boom.setParticles(shards);
    atlasUrls.forEach((u) => URL.revokeObjectURL(u));
    atlasUrls = urls;
    builtWidth = cssWidth;
    setStatus("");
    toggleBtn.disabled = false;
  } catch (err) {
    console.error(err);
    if (token !== buildToken) return;
    setStatus("couldn't load the interactive version :( ", CVS[key]);
  }
}

async function buildPage(page, cssWidth, top) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const cssScale = cssWidth / page.getViewport({ scale: 1 }).width;
  const cssVp = page.getViewport({ scale: cssScale });
  const vp = page.getViewport({ scale: cssScale * dpr });

  // 1. crisp render, transparent background so shards overlap nicely in flight
  const canvas = document.createElement("canvas");
  canvas.className = "cv-render";
  canvas.width = Math.ceil(vp.width);
  canvas.height = Math.ceil(vp.height);
  canvas.style.width = `${canvas.width / dpr}px`;
  canvas.style.height = `${canvas.height / dpr}px`;
  await page.render({
    canvasContext: canvas.getContext("2d"),
    viewport: vp,
    background: "rgba(0,0,0,0)",
  }).promise;

  const pageEl = document.createElement("div");
  pageEl.className = "cv-page";
  pageEl.style.top = `${top}px`;
  pageEl.style.width = `${cssVp.width}px`;
  pageEl.style.height = `${cssVp.height}px`;
  pageEl.style.setProperty("--scale-factor", cssScale);
  pageEl.append(canvas);

  // 2. invisible selectable text layer
  const textContent = await page.getTextContent();
  const textLayer = document.createElement("div");
  textLayer.className = "textLayer";
  pageEl.append(textLayer);
  await new pdfjs.TextLayer({ textContentSource: textContent, container: textLayer, viewport: cssVp }).render();

  // 3. clickable links (hyperref annotations)
  const linkLayer = document.createElement("div");
  linkLayer.className = "link-layer";
  for (const a of await page.getAnnotations()) {
    if (a.subtype !== "Link" || !a.url) continue;
    const [x1, y1, x2, y2] = cssVp.convertToViewportRectangle(a.rect);
    const link = document.createElement("a");
    link.href = a.url;
    if (!a.url.startsWith("mailto:")) { link.target = "_blank"; link.rel = "noopener"; }
    link.title = a.url.replace(/^mailto:/, "");
    Object.assign(link.style, {
      left: `${Math.min(x1, x2)}px`, top: `${Math.min(y1, y2)}px`,
      width: `${Math.abs(x2 - x1)}px`, height: `${Math.abs(y2 - y1)}px`,
    });
    linkLayer.append(link);
  }
  pageEl.append(linkLayer);

  // 4. shatter
  const { shards, url } = await shatter(canvas, vp, textContent, dpr, top);
  return { pageEl, shards, url, height: cssVp.height };
}

// ----------------------------- shattering -----------------------------
// every shard's pixels get packed into ONE atlas image; each shard is a plain
// <div> showing its slice of it via background-position. (one <canvas> per
// shard costs a backing buffer each and eats gigabytes with ~thousands of them.)
async function shatter(source, vp, textContent, dpr, pageTop) {
  const W = source.width, H = source.height;
  const residual = document.createElement("canvas");
  residual.width = W; residual.height = H;
  const rctx = residual.getContext("2d", { willReadFrequently: true });
  rctx.drawImage(source, 0, 0);

  const pieces = []; // { sx, sy, sw, sh, img: ImageData }
  // cut a device-pixel rect out of `residual`
  const take = (sx, sy, sw, sh) => {
    if (sw <= 0 || sh <= 0) return;
    pieces.push({ sx, sy, sw, sh, img: rctx.getImageData(sx, sy, sw, sh) });
    rctx.clearRect(sx, sy, sw, sh); // so no pixel is ever claimed twice
  };

  // --- words ---
  for (const it of textContent.items) {
    if (!it.str || !it.str.trim() || !it.width) continue;
    const m = pdfjs.Util.transform(vp.transform, it.transform);
    if (Math.abs(m[1]) > 1e-3 || Math.abs(m[2]) > 1e-3) continue; // rotated text -> tiles
    const fh = Math.abs(m[3]);

    const x0 = Math.max(0, Math.floor(m[4] - 1));
    const x1 = Math.min(W, Math.ceil(m[4] + it.width * vp.scale + 1));
    const y0 = Math.max(0, Math.floor(m[5] - fh * 0.85));
    const y1 = Math.min(H, Math.ceil(m[5] + fh * 0.28));
    const bw = x1 - x0, bh = y1 - y0;
    if (bw <= 0 || bh <= 0) continue;

    const px = rctx.getImageData(x0, y0, bw, bh).data;
    const inkAt = (x, y) => px[(y * bw + x) * 4 + 3] > ALPHA_MIN;

    // which columns have any ink?
    const colInk = new Uint8Array(bw);
    for (let x = 0; x < bw; x++)
      for (let y = 0; y < bh; y++) if (inkAt(x, y)) { colInk[x] = 1; break; }

    // group inked columns into words, splitting on wide blank gaps
    const gap = Math.max(2, fh * WORD_GAP);
    const words = [];
    let start = -1, last = -1;
    for (let x = 0; x < bw; x++) {
      if (!colInk[x]) continue;
      if (start < 0) start = x;
      else if (x - last - 1 >= gap) { words.push([start, last]); start = x; }
      last = x;
    }
    if (start >= 0) words.push([start, last]);

    for (const [a, b] of words) {
      let top = -1, bottom = -1;
      for (let y = 0; y < bh; y++)
        for (let x = a; x <= b; x++)
          if (inkAt(x, y)) { if (top < 0) top = y; bottom = y; break; }
      if (top < 0) continue;
      const sx = Math.max(0, x0 + a - 1), ex = Math.min(W, x0 + b + 2);
      const sy = Math.max(0, y0 + top - 1), ey = Math.min(H, y0 + bottom + 2);
      take(sx, sy, ex - sx, ey - sy);
    }
  }

  // --- leftover ink (rules, bullets drawn as paths, etc.) -> tiles ---
  const t = Math.max(4, Math.round(TILE * dpr));
  const all = rctx.getImageData(0, 0, W, H).data;
  for (let ty = 0; ty < H; ty += t) {
    for (let tx = 0; tx < W; tx += t) {
      let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
      const ex = Math.min(W, tx + t), ey = Math.min(H, ty + t);
      for (let y = ty; y < ey; y++)
        for (let x = tx; x < ex; x++)
          if (all[(y * W + x) * 4 + 3] > 0) {
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
          }
      if (maxX >= 0) take(minX, minY, maxX - minX + 1, maxY - minY + 1);
    }
  }

  // --- pack all pieces into one atlas (simple shelf packing, 1px gutters) ---
  const AW = W;
  let ax = 0, ay = 0, shelfH = 0;
  for (const p of pieces) {
    if (ax + p.sw > AW) { ax = 0; ay += shelfH + 1; shelfH = 0; }
    p.ax = ax; p.ay = ay;
    ax += p.sw + 1;
    shelfH = Math.max(shelfH, p.sh);
  }
  const atlas = document.createElement("canvas");
  atlas.width = AW;
  atlas.height = Math.max(1, ay + shelfH);
  const actx = atlas.getContext("2d");
  for (const p of pieces) actx.putImageData(p.img, p.ax, p.ay);

  const blob = await new Promise((done) => atlas.toBlob(done));
  const url = URL.createObjectURL(blob);
  atlas.width = atlas.height = 0; // free it now, the blob has the pixels
  const img = new Image();
  img.src = url;
  await img.decode(); // so shards never flash blank on the first explode

  const bgSize = `${AW / dpr}px ${img.height / dpr}px`;
  const shards = pieces.map((p) => {
    const x = p.sx / dpr, y = p.sy / dpr + pageTop, w = p.sw / dpr, h = p.sh / dpr;
    const el = document.createElement("div");
    el.className = "shard";
    el.style.cssText =
      `left:${x}px;top:${y}px;width:${w}px;height:${h}px;` +
      `background-image:url(${url});background-size:${bgSize};` +
      `background-position:${-p.ax / dpr}px ${-p.ay / dpr}px`;
    return { el, ox: x, oy: y, w, h };
  });
  return { shards, url };
}

// ----------------------------- ui -----------------------------
function setStatus(text, fallbackHref) {
  statusEl.textContent = text;
  if (fallbackHref) {
    const a = document.createElement("a");
    a.href = fallbackHref;
    a.textContent = "here's the pdf instead";
    statusEl.append(a);
  }
  statusEl.hidden = !text;
}

async function putBack() {
  toggleBtn.textContent = "resume?";
  toggleBtn.classList.remove("active");
  await boom.reset();
  if (boom.running) return; // exploded again while gliding home
  stage.classList.remove("exploded");
  if (staleLayout) { staleLayout = false; build(currentCV); }
}

toggleBtn.addEventListener("click", () => {
  if (boom.running) return putBack();
  stage.classList.add("exploded");
  toggleBtn.textContent = "restart!!";
  toggleBtn.classList.add("active");
  boom.explode();
});

async function choose(key, push = true) {
  if (!CVS[key]) key = DEFAULT_CV;
  if (key === currentCV) return;
  currentCV = key;
  for (const b of choiceBtns) b.setAttribute("aria-pressed", String(b.dataset.cv === key));
  pdfLink.href = CVS[key];
  if (push) {
    const url = new URL(location.href);
    url.searchParams.set("cv", key);
    history.replaceState(null, "", url);
  }
  if (boom.running) await putBack();
  build(key);
}

for (const b of choiceBtns) b.addEventListener("click", () => choose(b.dataset.cv));

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (stage.clientWidth === builtWidth) return;
    if (boom.running) staleLayout = true;
    else build(currentCV);
  }, 200);
});

choose(new URLSearchParams(location.search).get("cv") ?? DEFAULT_CV, false);
