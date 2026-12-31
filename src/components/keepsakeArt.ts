import { printConstellation } from "./classWord";

type Pen = CanvasRenderingContext2D;
const navy = "#0c2455",
  gold = "#ffdd9e";

function glow(c: Pen, x: number, y: number, radius: number) {
  const light = c.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(0.1, gold);
  light.addColorStop(0.3, "#ffb95677");
  light.addColorStop(1, "#fe8f3400");
  c.fillStyle = light;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// A brass-edged print under the same constellation as The Last Bell.
export function foreverArt(c: Pen, img: HTMLImageElement, meta: string) {
  c.save();
  const sky = c.createRadialGradient(470, 350, 45, 470, 350, 1000);
  sky.addColorStop(0, "#2e589e");
  sky.addColorStop(0.55, "#0e2046");
  sky.addColorStop(1, "#040819");
  c.fillStyle = sky;
  c.fillRect(0, 0, 1080, 1350);
  for (let i = 0; i < 380; i++) {
    const x = (i * 149) % 1080,
      y = (i * i * 37 + 5) % 1351;
    if (x > 76 && x < 1004 && y > 840 && y < 1220) continue;
    if (i % 17 === 0) glow(c, x, y, 9);
    else {
      c.fillStyle = i % 4 === 0 ? "#fff3cfca" : "#c3dbff8a";
      c.fillRect(x, y, 2, 2);
    }
  }
  c.translate(540, 106);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++)
      glow(
        c,
        side * (383 + 11 * i),
        Math.sin(i * 2.4) * 9,
        i % 4 ? 4 : 12 - i * 0.9,
      );
  }
  c.scale(1.16, 1.16);
  printConstellation(c);
  c.restore();

  c.save();
  c.translate(540, 508);
  const scale = Math.min(946 / img.naturalWidth, 606 / img.naturalHeight);
  const w = img.naturalWidth * scale,
    h = img.naturalHeight * scale;
  c.strokeStyle = gold;
  c.lineWidth = 2;
  c.strokeRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16);
  for (const x of [-w / 2 - 8, w / 2 + 8]) {
    for (const y of [-h / 2 - 8, h / 2 + 8]) glow(c, x, y, 23);
  }
  c.drawImage(img, -w / 2, -h / 2, w, h);
  c.restore();
  c.save();
  c.strokeStyle = "#ffdd9e72";
  c.strokeRect(27, 27, 1026, 1296);
  c.fillStyle = gold;
  c.font = "italic 57px Instrument";
  c.fillText("2024 — 2027", 64, 1283);
  c.font = "650 27px Manrope";
  c.textAlign = "right";
  c.fillText(meta, 1010, 1275, 732);
  c.restore();
}

// Air mail with a paper plane, perforated stamp and a hand-cancelled year.
export function letterArt(
  c: Pen,
  img: HTMLImageElement,
  year: string,
  title: string,
) {
  c.save();
  c.fillStyle = "#f9f7ec";
  c.fillRect(0, 0, 1080, 1350);
  for (let i = 0; i < 26; i++) {
    c.fillStyle = i % 2 ? "#2156af" : "#8bbede";
    for (const y of [0, 1326]) {
      const x = i * 45 - 45;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 23, y);
      c.lineTo(x + 3, y + 24);
      c.lineTo(x - 20, y + 24);
      c.fill();
    }
  }
  c.fillStyle = navy;
  c.font = "italic 92px Instrument";
  c.fillText("Nexuz", 62, 146);
  c.font = "650 26px Manrope";
  c.fillText(title, 305, 127, 423);
  c.save();
  c.translate(941, 123);
  c.rotate(0.082);
  c.fillStyle = "#2455ad";
  c.fillRect(-60, -72, 120, 144);
  c.fillStyle = "#f9f7ec";
  for (let i = 0; i <= 12; i++) {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(60 * s, i * 12 - 72, 3.6, 0, Math.PI * 2);
      c.fill();
      if (i <= 10) {
        c.beginPath();
        c.arc(i * 12 - 60, 72 * s, 3.6, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  c.font = "italic 91px Instrument";
  c.textAlign = "center";
  c.fillText("N", -2, 32);
  c.rotate(-0.24);
  c.strokeStyle = navy;
  c.lineWidth = 2;
  c.fillStyle = navy;
  for (const r of [50, 56]) {
    c.beginPath();
    c.arc(-102, 1, r, 0, Math.PI * 2);
    c.stroke();
  }
  c.font = "650 26px Manrope";
  c.fillText(year, -102, 10, 78);
  for (const y of [18, 28, 38]) {
    c.beginPath();
    c.moveTo(-52, y);
    c.bezierCurveTo(-18, y + 19, 8, y - 18, 40, y);
    c.stroke();
  }
  c.restore();
  c.save();
  c.translate(540, 514);
  c.rotate(-0.034);
  const scale = Math.min(916 / img.naturalWidth, 559 / img.naturalHeight);
  const w = img.naturalWidth * scale,
    h = img.naturalHeight * scale;
  c.fillStyle = "#d4cebc";
  c.fillRect(-w / 2 - 14, -h / 2 - 9, w + 33, h + 33);
  c.fillStyle = "white";
  c.fillRect(-w / 2 - 16, -h / 2 - 16, w + 32, h + 32);
  c.drawImage(img, -w / 2, -h / 2, w, h);
  c.fillStyle = "#dec991bb";
  c.rotate(0.021);
  c.fillRect(-103, -h / 2 - 44, 206, 46);
  c.restore();
  c.strokeStyle = "#3569b3";
  c.setLineDash([10, 12]);
  c.lineWidth = 3;
  c.stroke(
    new Path2D(
      "M-10 1235 C190 1180 260 1310 375 1260 S370 1176 352 1224 S675 1300 885 1240",
    ),
  );
  c.fillStyle = "#2455ad";
  c.fill(
    new Path2D(
      "M870 1220 L1011 1198 L948 1294 L927 1254 L987 1212 L915 1246 Z M920 1260 L929 1277 L914 1285 Z",
    ),
  );
  c.restore();
}
