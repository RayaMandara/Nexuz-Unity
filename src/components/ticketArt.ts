const ink = "#132138",
  paper = "#faf0d8",
  red = "#c9432e";

// A small repeating tooth in the paper, fixed so it stays still while typing.
let grain: HTMLCanvasElement | undefined;
function stock() {
  if (grain) return grain;
  grain = document.createElement("canvas");
  grain.width = grain.height = 128;
  const c = grain.getContext("2d")!;
  const tile = c.createImageData(128, 128);
  for (let i = 0; i < tile.data.length; i += 4) {
    tile.data[i] = 56;
    tile.data[i + 3] = Math.random() ** 3 * 21;
  }
  c.putImageData(tile, 0, 0);
  return grain;
}

export function ticketArt(
  c: CanvasRenderingContext2D,
  img: HTMLImageElement,
  year: string,
  meta: string,
) {
  c.save();
  c.fillStyle = paper;
  c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = red;
  c.fillRect(0, 0, 1080, 140);
  c.fillRect(0, 1223, 1080, 127);
  c.fillStyle = c.createPattern(stock(), "repeat")!;
  c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = paper;
  c.textAlign = "center";
  c.font = "italic 104px Instrument";
  c.fillText("Nexuz", 540, 109);

  // Mirrored stepped wings, like the lights on a cinema marquee.
  for (const side of [1, -1]) {
    c.save();
    c.translate(540, 77);
    c.scale(side, 1);
    for (const i of [-1, 0, 1])
      c.fillRect(168, i * 12 - 2, 305 - 36 * Math.abs(i), i ? 2 : 5);
    c.beginPath();
    c.moveTo(145, -18);
    c.lineTo(157, 0);
    c.lineTo(145, 18);
    c.lineTo(133, 0);
    c.fill();
    c.restore();
  }

  // The two perforated edges and tear-off stub.
  c.fillStyle = ink;
  c.beginPath();
  for (const y of [0, 1350]) {
    for (let x = 15; x < 1080; x += 30) {
      c.moveTo(x + 7, y);
      c.arc(x, y, 7, 0, Math.PI * 2);
    }
  }
  for (const x of [0, 1080]) {
    c.moveTo(x + 32, 1223);
    c.arc(x, 1223, 32, 0, Math.PI * 2);
  }
  c.fill();
  for (let x = 40; x < 1040; x += 22) c.fillRect(x, 1221, 11, 4);
  c.strokeStyle = red;
  c.lineWidth = 2;
  for (const x of [22, 30]) c.strokeRect(x, 140, 1080 - 2 * x, 1040);

  // Expose the full negative. Only the surrounding engraved rays are clipped.
  c.save();
  c.translate(540, 488);
  c.fillRect(-483, -324, 966, 648);
  c.beginPath();
  c.rect(-483, -324, 966, 648);
  c.clip();
  c.strokeStyle = "#f4d09952";
  c.lineWidth = 1.4;
  c.beginPath();
  for (let i = 0; i < 168; i++) {
    const angle = (i * Math.PI) / 84;
    c.moveTo(0, 0);
    c.lineTo(610 * Math.cos(angle), 610 * Math.sin(angle));
  }
  c.stroke();
  const scale = Math.min(966 / img.naturalWidth, 648 / img.naturalHeight);
  const w = img.naturalWidth * scale,
    h = img.naturalHeight * scale;
  c.fillStyle = paper;
  c.fillRect(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10);
  c.drawImage(img, -w / 2, -h / 2, w, h);
  c.restore();
  c.strokeStyle = ink;
  c.lineWidth = 2;
  c.strokeRect(49, 156, 982, 664);

  c.fillStyle = paper;
  c.textAlign = "left";
  c.font = "650 30px Manrope";
  c.fillText(meta, 57, 1294, 654);
  // A decorative bar pattern derived from the photo's year.
  let x = 751;
  for (const digit of String(year).slice(0, 4)) {
    const code = digit.charCodeAt(0);
    for (let i = 0; i < 6; i++) {
      c.fillRect(x, 1258, code & (1 << i) ? 8 : 3, 50);
      x += 11;
    }
  }
  c.restore();
}
