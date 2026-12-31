import type { Photo } from "./Orbit";
import { foreverArt, letterArt } from "./keepsakeArt";
import { ticketArt } from "./ticketArt";

export const cardStyles = [
  { id: "forever", label: "Abadi", en: "Forever" },
  { id: "ticket", label: "Tiket", en: "Ticket" },
  { id: "letter", label: "Surat", en: "Letter" },
  { id: "album", label: "Album", en: "Album" },
  { id: "film", label: "Film", en: "Film" },
  { id: "orbit", label: "Orbit", en: "Orbit" },
] as const;
export type CardStyle = (typeof cardStyles)[number]["id"];
type Pen = CanvasRenderingContext2D;
const white = "#fffdfa",
  ink = "#060912",
  blue = "#2455ed",
  gold = "#ffda88";

function line(c: Pen, x: number, y: number, to: number) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(to, y);
  c.stroke();
}

// Wrap at word boundaries and split very long words without chopping emoji.
function wrap(c: Pen, text: string, width: number) {
  const lines: string[] = [];
  let current = "";
  for (const word of text.trim().split(/\s+/)) {
    const next = current ? current + " " + word : word;
    if (c.measureText(next).width <= width) {
      current = next;
      continue;
    }
    if (current) lines.push(current);
    current = word;
    if (c.measureText(word).width > width) {
      current = "";
      const parts = new Intl.Segmenter(undefined, {
        granularity: "grapheme",
      }).segment(word);
      for (const { segment } of parts) {
        if (current && c.measureText(current + segment).width > width) {
          lines.push(current);
          current = "";
        }
        current += segment;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawMessage(
  c: Pen,
  text: string,
  y: number,
  height: number,
  width: number,
) {
  if (!text.trim()) return;
  for (let size = 42; size >= 20; size -= 2) {
    c.font = "500 " + size + "px Manrope";
    const lines = wrap(c, text, width);
    const gap = size * 1.36;
    if (lines.length * gap > height && size > 20) continue;
    lines.forEach((l, i) =>
      c.fillText(
        l,
        c.textAlign === "center" ? 540 : 62,
        y + size + i * gap,
        width,
      ),
    );
    break;
  }
}

function orbitSky(c: Pen) {
  const sky = c.createRadialGradient(560, 540, 100, 550, 550, 860);
  sky.addColorStop(0, blue);
  sky.addColorStop(0.55, "#123cb7");
  sky.addColorStop(1, ink);
  c.fillStyle = sky;
  c.fillRect(0, 0, 1080, 1350);
  c.save();
  for (let i = 0; i < 88; i++) {
    c.fillStyle = i % 5 ? "#ffffff65" : white;
    c.beginPath();
    c.arc(
      (i * 433) % 1080,
      (i * i * 13 + 50) % 1350,
      i % 5 ? 1.2 : 2,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  for (const [cy, rx, ry, angle, t] of [
    [530, 760, 365, -0.42, 5.02],
    [1515, 930, 260, -0.12, 4.95],
  ]) {
    c.save();
    c.translate(540, cy);
    c.rotate(angle);
    c.strokeStyle = "#afccff88";
    c.lineWidth = 1.7;
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    c.stroke();
    const x = rx * Math.cos(t),
      y = ry * Math.sin(t);
    const glow = c.createRadialGradient(x, y, 0, x, y, 32);
    glow.addColorStop(0, white);
    glow.addColorStop(0.17, white);
    glow.addColorStop(0.42, "#afccff90");
    glow.addColorStop(1, "#afccff00");
    c.fillStyle = glow;
    c.fillRect(x - 32, y - 32, 64, 64);
    c.restore();
  }
  c.restore();
}

function filmRail(c: Pen, y: number) {
  c.fillStyle = "#fffdfaab";
  for (let i = 0; i < 18; i++) {
    c.beginPath();
    c.roundRect(32 + i * 58, y, 30, 19, 4);
    c.fill();
  }
}

function heart(c: Pen) {
  c.save();
  c.translate(938, 1206);
  c.rotate(-0.18);
  c.strokeStyle = blue;
  c.lineWidth = 6;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(0, 26);
  c.bezierCurveTo(-92, -52, -32, -85, 0, -31);
  c.bezierCurveTo(32, -95, 94, -78, 4, 32);
  c.stroke();
  c.restore();
}

export function renderCard(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  photo: Photo,
  style: CardStyle,
  heading: string,
  message: string,
) {
  const c = canvas.getContext("2d")!;
  const album = style === "album",
    film = style === "film";
  const classic = album || film || style === "orbit";
  const title = photo.title?.trim() || "";
  const headingText = heading || title;
  const meta = [heading && title, photo.year].filter(Boolean).join("   /   ");
  let accent = album ? blue : film ? gold : white;
  let body = album ? ink : white;
  c.save();
  c.scale(canvas.width / 1080, canvas.height / 1350);
  c.imageSmoothingQuality = "high";
  let headingY = 935;
  if (style === "forever") {
    foreverArt(c, img, meta);
    accent = gold;
  } else if (style === "ticket") {
    ticketArt(c, img, photo.year, meta);
    accent = "#bd3825";
    body = "#132138";
    headingY = 930;
  } else if (style === "letter") {
    letterArt(c, img, photo.year, heading ? title : "");
    accent = "#2455ad";
    body = "#0c2455";
  } else {
    c.fillStyle = album ? "#fcf8ef" : ink;
    c.fillRect(0, 0, 1080, 1350);
    if (style === "orbit") orbitSky(c);
    const maxWidth = film ? 1032 : album ? 966 : 932;
    const maxHeight = album ? 792 : film ? 724 : 664;
    const scale = Math.min(
      maxWidth / img.naturalWidth,
      maxHeight / img.naturalHeight,
    );
    const w = img.naturalWidth * scale,
      h = img.naturalHeight * scale;
    const cy = album ? 443 : film ? 442 : 495;
    c.save();
    c.translate(540, cy);
    if (style === "orbit") {
      c.rotate(-0.044);
      c.fillStyle = white;
      c.fillRect(-w / 2 - 11, -h / 2 - 11, w + 22, h + 22);
    }
    c.drawImage(img, -w / 2, -h / 2, w, h);
    c.restore();
    if (film) {
      filmRail(c, cy - h / 2 - 40);
      filmRail(c, cy + h / 2 + 21);
    }
    const start = cy + h / 2;
    const top = Math.min(890, start + (film ? 116 : album ? 42 : 85));
    headingY = (top + 900) / 2 + 64;
  }
  // The title becomes the headline when no dedication is supplied.
  c.textAlign = album ? "left" : "center";
  c.fillStyle = accent;
  let size = album ? 100 : 94;
  c.font = "italic " + size + "px Instrument";
  size = Math.min(
    size,
    Math.floor((size * 940) / Math.max(1, c.measureText(headingText).width)),
  );
  c.font = "italic " + Math.max(48, size) + "px Instrument";
  const lines = size < 48 ? wrap(c, headingText, 940) : [headingText];
  const split = lines.length === 2;
  if (split) c.fillText(lines[0], album ? 60 : 540, headingY - 26, 948);
  const baseline = headingY + (split ? 26 : 0);
  c.fillText(split ? lines[1] : headingText, album ? 60 : 540, baseline, 948);
  c.fillStyle = body;
  drawMessage(
    c,
    message,
    baseline + 30,
    (style === "ticket" ? 1160 : 1192) - baseline - 30,
    album ? 824 : 900,
  );

  if (classic) {
    c.fillStyle = accent;
    c.strokeStyle = album ? "#2455ed66" : "#ffffff57";
    c.lineWidth = 1.5;
    if (album) {
      heart(c);
      line(c, 62, 1230, 848);
    }
    c.font = "italic 66px Instrument";
    c.textAlign = "left";
    c.fillText("Nexuz", 56, style === "orbit" ? 101 : 1310);
    c.font = "650 28px Manrope";
    c.textAlign = "right";
    c.fillText(meta, 1020, style === "orbit" ? 74 : 1300, 752);
  }
  c.restore();
}
