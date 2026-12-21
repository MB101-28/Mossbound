import { COTTAGE_HEIGHT, COTTAGE_WIDTH, FURNITURE, SPECIES } from './data';
import {
  Direction,
  HouseStyle,
  NPCDef,
  PlacedFurniture,
  PlayerAction,
  PlayerAppearance,
  Season,
  Weather,
  WildlifeEntity,
} from './types';
import { SeasonPaletteRGB, WeatherAtmosphereState } from './weather';

// Deterministic integer hash
export function hashTile(x: number, y: number): number {
  return (((x * 73856093) ^ (y * 19349663)) >>> 0) % 1000;
}

/**
 * Draw the iconic cozy mossy hillside cottage exterior inspired by Reference Image 1,
 * complete with curved stone retaining wall, hobbit-dome mossy roof & skylight,
 * herb bunting, alchemy workbench, easel & stool, ceramic dye jars, wooden dye tubs,
 * stained-glass window, floral door garland, and seasonal snow/leaf coverage.
 */
export function drawMossyCottageExterior(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  w: number,
  h: number,
  s: number,
  pal: SeasonPaletteRGB,
  atm: WeatherAtmosphereState,
  isNight: boolean,
  isEvening: boolean,
  timeSec: number
) {
  const glow = isNight || isEvening || atm.snowCover > 0.35;
  const snow = atm.snowCover;
  const leaves = atm.leafCover;
  const cx = px + w * 0.5;

  // Soft wide terrace grounding shadow
  ctx.fillStyle = 'rgba(22, 34, 24, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, py + h * 0.99, w * 0.52, h * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---- Curved Ashlar Stone Retaining Wall flanking left & right of cottage ----
  const drawWallSection = (wx: number, wy: number, ww: number, wh: number) => {
    // Ground contact shadow beneath retaining wall
    ctx.fillStyle = 'rgba(22, 34, 24, 0.25)';
    ctx.fillRect(wx, wy + wh - 2, ww, 5);
    // Warm mortar base
    ctx.fillStyle = '#574e41';
    ctx.fillRect(wx, wy, ww, wh);
    // Staggered horizontal ashlar cobble courses (wider than tall!)
    const rows = 5;
    const rh = wh / rows;
    const bw = s * 0.65;
    const cols = Math.ceil(ww / bw) + 1;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : -bw * 0.48;
      for (let c = 0; c < cols; c++) {
        const rawX = wx + c * bw + off;
        const sx = Math.max(wx + 1, rawX);
        const ex = Math.min(wx + ww - 1, rawX + bw - 2);
        const sw = ex - sx;
        if (sw <= 3) continue;
        const sy = wy + r * rh + 1;
        const sh = rh - 2;
        const tone = (r * 7 + c * 11) % 3;
        ctx.fillStyle = tone === 0 ? '#918571' : tone === 1 ? '#827664' : '#a19580';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = tone === 2 ? '#b8ac95' : '#a89c86';
        ctx.fillRect(sx + 1, sy, Math.max(1, sw - 2), 2);
        if ((r + c) % 3 === 0 && snow < 0.5) {
          ctx.fillStyle = pal.roofMossMain;
          ctx.fillRect(sx + 2, sy + sh - 2, Math.min(6, sw - 3), 2);
        }
      }
    }
    // Overhanging grassy / mossy / snowy lip on top of retaining wall
    ctx.fillStyle = snow > 0.35 ? '#d0e2e8' : pal.roofMossDark;
    ctx.fillRect(wx - 2, wy - 5, ww + 4, 8);
    ctx.fillStyle = snow > 0.35 ? '#f2f9fc' : pal.roofMossLight;
    ctx.fillRect(wx - 1, wy - 6, ww + 2, 4);
  };
  drawWallSection(px - s * 2.5, py + h * 0.24, s * 2.9, h * 0.64);
  drawWallSection(px + w - s * 0.4, py + h * 0.24, s * 2.8, h * 0.64);

  // ---- Lush Arched Mossy Turf Roof Dome ----
  // Outer dark outline shadow
  ctx.fillStyle = '#2d432e';
  ctx.beginPath();
  ctx.ellipse(cx, py + h * 0.38, w * 0.58, h * 0.58, 0, Math.PI, 0);
  ctx.fill();

  // Mid mossy turf layer
  ctx.fillStyle = snow > 0.55 ? '#9ebcbc' : pal.roofMossDark;
  ctx.beginPath();
  ctx.ellipse(cx, py + h * 0.37, w * 0.55, h * 0.55, 0, Math.PI, 0);
  ctx.fill();

  // Upper bright mossy crown
  ctx.fillStyle = snow > 0.4 ? '#cfe4e8' : pal.roofMossMain;
  ctx.beginPath();
  ctx.ellipse(cx, py + h * 0.33, w * 0.5, h * 0.48, 0, Math.PI, 0);
  ctx.fill();

  // Sunlit crest highlight
  ctx.fillStyle = snow > 0.25 ? '#eef7f9' : pal.roofMossLight;
  ctx.beginPath();
  ctx.ellipse(cx - w * 0.04, py + h * 0.22, w * 0.38, h * 0.28, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();

  // Sunken circular roof skylight / chimney ring on left-top slope (Signature Ref 1 detail!)
  const skyX = px + w * 0.27;
  const skyY = py + h * 0.04;
  ctx.fillStyle = '#5c412d';
  ctx.beginPath();
  ctx.ellipse(skyX, skyY, s * 0.46, s * 0.24, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334d54';
  ctx.beginPath();
  ctx.ellipse(skyX, skyY, s * 0.34, s * 0.16, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = glow ? '#ffda75' : '#65858c';
  ctx.beginPath();
  ctx.ellipse(skyX, skyY, s * 0.2, s * 0.09, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Cozy puff of chimney smoke in evening / winter / cool days
  if (glow || atm.snowCover > 0.2 || atm.leafCover > 0.2) {
    for (let i = 0; i < 3; i++) {
      const puffT = (timeSec * 0.45 + i * 0.33) % 1;
      const sx = skyX + Math.sin(timeSec * 1.3 + i) * 4 + puffT * 8;
      const sy = skyY - 4 - puffT * 18;
      ctx.globalAlpha = (1 - puffT) * 0.48;
      ctx.fillStyle = '#f2f0e6';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5 + puffT * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Daisies / fallen leaves / snow clumps on the mossy roof dome
  const roofSpots: [number, number][] = [
    [0.14, 0.18], [0.22, 0.06], [0.42, -0.06], [0.56, -0.08],
    [0.68, -0.02], [0.78, 0.08], [0.85, 0.2], [0.35, 0.0],
    [0.5, -0.14], [0.72, 0.12], [0.28, 0.24],
  ];
  for (let i = 0; i < roofSpots.length; i++) {
    const [fx, fy] = roofSpots[i];
    if (snow > 0.45) {
      ctx.fillStyle = '#f6fbff';
      ctx.fillRect(px + w * fx - 1, py + h * fy, 4, 2);
    } else if (leaves > 0.3) {
      ctx.fillStyle = i % 3 === 0 ? '#e66e33' : i % 3 === 1 ? '#f2b144' : '#c94c38';
      ctx.fillRect(px + w * fx, py + h * fy, 3, 2);
    } else {
      ctx.fillStyle = i % 3 === 0 ? '#faf2d6' : '#f5d25d';
      ctx.fillRect(px + w * fx, py + h * fy, 2.5, 2.5);
    }
  }

  // Warm smooth stone boulders peeking along top ridge of turf dome
  ctx.fillStyle = '#a39988';
  ctx.fillRect(px + w * 0.42, py - h * 0.17, s * 0.36, s * 0.22);
  ctx.fillRect(px + w * 0.62, py - h * 0.12, s * 0.32, s * 0.2);
  ctx.fillStyle = snow > 0.4 ? '#f2f9fc' : '#c7beaa';
  ctx.fillRect(px + w * 0.43, py - h * 0.18, s * 0.32, s * 0.1);
  ctx.fillRect(px + w * 0.63, py - h * 0.13, s * 0.28, s * 0.08);

  // ---- Arched Timber Roof Gable Overhang ----
  ctx.fillStyle = '#2d1f18';
  ctx.beginPath();
  ctx.arc(cx, py + h * 0.52, w * 0.43, Math.PI * 1.03, -Math.PI * 0.03);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#283d40';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, py + h * 0.52, w * 0.43, Math.PI * 1.03, -Math.PI * 0.03);
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = '#3c6166';
  ctx.stroke();

  // Warm cream plaster facade & wood framing
  const fx = px + w * 0.14;
  const fy = py + h * 0.34;
  const fw = w * 0.72;
  const fh = h * 0.65;
  ctx.fillStyle = '#efe3cb';
  ctx.fillRect(fx, fy, fw, fh);

  // Subtle vertical plaster shade near eaves
  ctx.fillStyle = 'rgba(92, 65, 45, 0.14)';
  ctx.fillRect(fx, fy, fw, h * 0.08);

  // Warm curved roof gable cream arch filling
  ctx.fillStyle = '#ece0c7';
  ctx.beginPath();
  ctx.arc(cx, py + h * 0.51, w * 0.38, Math.PI * 1.08, -Math.PI * 0.08);
  ctx.fill();

  // Timber frame beams (diagonal braces matching Reference Image 1!)
  ctx.strokeStyle = '#5e3c27';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  // Outer vertical posts
  ctx.moveTo(fx + 2, fy + 4);
  ctx.lineTo(fx + 2, fy + fh);
  ctx.moveTo(fx + fw - 2, fy + 4);
  ctx.lineTo(fx + fw - 2, fy + fh);
  // Horizontal lintel
  ctx.moveTo(fx, fy + h * 0.12);
  ctx.lineTo(fx + fw, fy + h * 0.12);
  // Diagonal gable braces
  ctx.moveTo(fx + w * 0.14, fy + h * 0.12);
  ctx.lineTo(fx + w * 0.24, fy - h * 0.05);
  ctx.moveTo(fx + fw - w * 0.14, fy + h * 0.12);
  ctx.lineTo(fx + fw - w * 0.24, fy - h * 0.05);
  ctx.stroke();

  // Inner dark outline along wood posts
  ctx.strokeStyle = '#382418';
  ctx.lineWidth = 1;
  ctx.strokeRect(fx, fy + h * 0.12, fw, fh - h * 0.12);

  // ---- Arched Lattice Attic Window ----
  ctx.fillStyle = '#4f3524';
  ctx.beginPath();
  ctx.arc(cx, py + h * 0.27, w * 0.095, Math.PI, 0);
  ctx.lineTo(cx + w * 0.095, py + h * 0.38);
  ctx.lineTo(cx - w * 0.095, py + h * 0.38);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = glow ? '#ffd973' : '#7b6b59';
  ctx.beginPath();
  ctx.arc(cx, py + h * 0.27, w * 0.072, Math.PI, 0);
  ctx.lineTo(cx + w * 0.072, py + h * 0.36);
  ctx.lineTo(cx - w * 0.072, py + h * 0.36);
  ctx.closePath();
  ctx.fill();
  // Cross lattice
  ctx.strokeStyle = '#4f3524';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.06, py + h * 0.22);
  ctx.lineTo(cx + w * 0.06, py + h * 0.35);
  ctx.moveTo(cx + w * 0.06, py + h * 0.22);
  ctx.lineTo(cx - w * 0.06, py + h * 0.35);
  ctx.stroke();

  // ---- Left Stained-Glass Botanical Amber Window ----
  const lx = px + w * 0.18;
  const ly = py + h * 0.48;
  const lw = w * 0.15;
  const lh = h * 0.42;
  if (glow) {
    ctx.fillStyle = 'rgba(255, 206, 102, 0.24)';
    ctx.beginPath();
    ctx.arc(lx + lw * 0.5, ly + lh * 0.5, s * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#523624';
  ctx.fillRect(lx - 1.5, ly - 1.5, lw + 3, lh + 3);
  ctx.fillStyle = glow ? '#ffca59' : '#d69945';
  ctx.fillRect(lx, ly, lw, lh);
  // Decorative botanical ruby/sage stained glass motifs
  ctx.fillStyle = '#c45b3f';
  ctx.fillRect(lx + 2, ly + 4, lw * 0.36, lh * 0.28);
  ctx.fillRect(lx + lw * 0.5, ly + lh * 0.52, lw * 0.35, lh * 0.26);
  ctx.fillStyle = '#709e5d';
  ctx.fillRect(lx + lw * 0.48, ly + 6, lw * 0.36, lh * 0.2);
  ctx.fillStyle = '#fff0a8';
  ctx.fillRect(lx + 3, ly + lh * 0.42, lw * 0.34, lh * 0.25);

  // ---- Arched Blue-Teal Front Door + Floral Garland ----
  const dx = px + w * 0.4;
  const dy = py + h * 0.52;
  const dw = w * 0.2;
  const dh = h * 0.47;
  ctx.fillStyle = '#334d52';
  ctx.fillRect(dx - 2, dy - 2, dw + 4, dh + 2);
  ctx.fillStyle = '#3f6d75';
  ctx.fillRect(dx, dy, dw, dh);
  // Vertical plank lines
  ctx.fillStyle = '#2e5157';
  ctx.fillRect(dx + dw * 0.33, dy, 1.5, dh);
  ctx.fillRect(dx + dw * 0.66, dy, 1.5, dh);
  // Little diamond door window
  ctx.fillStyle = glow ? '#ffe082' : '#736552';
  ctx.fillRect(dx + dw * 0.34, dy + dh * 0.14, dw * 0.32, dh * 0.18);
  // Brass doorknob
  ctx.fillStyle = '#e8c45f';
  ctx.fillRect(dx + dw * 0.74, dy + dh * 0.52, 3, 3);
  // Lush flowering vine garland arching above the door
  ctx.fillStyle = snow > 0.5 ? '#c6dede' : '#3d7042';
  ctx.fillRect(dx - 5, dy - 7, dw + 10, 7);
  ctx.fillStyle = snow > 0.5 ? '#eef7f9' : '#6ca864';
  ctx.fillRect(dx - 3, dy - 9, dw + 6, 5);
  if (snow < 0.45) {
    ctx.fillStyle = '#f28da4';
    ctx.fillRect(dx + 2, dy - 7, 3, 3);
    ctx.fillRect(dx + dw - 6, dy - 6, 3, 3);
    ctx.fillStyle = '#f7d56a';
    ctx.fillRect(dx + dw * 0.46, dy - 8, 3, 3);
  }

  // ---- Right Shuttered Window & Pink Flower Planter Box ----
  const rx = px + w * 0.65;
  const ry = py + h * 0.49;
  const rw = w * 0.17;
  const rh = h * 0.24;
  ctx.fillStyle = '#2c464a';
  ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);
  ctx.fillStyle = glow ? '#ffd56b' : '#4f7a80';
  ctx.fillRect(rx, ry, rw, rh);
  ctx.fillStyle = '#334c4f';
  ctx.fillRect(rx + rw * 0.46, ry, 1.5, rh);
  // Window box filled with blooms
  const bx = rx - 2;
  const by = py + h * 0.76;
  ctx.fillStyle = '#5c3f2c';
  ctx.fillRect(bx, by, rw + 4, h * 0.18);
  ctx.fillStyle = '#7a5439';
  ctx.fillRect(bx + 1, by + 1, rw + 2, h * 0.06);
  ctx.fillStyle = snow > 0.45 ? '#e4f1f2' : '#4a854a';
  ctx.fillRect(bx + 1, by - 6, rw + 2, 7);
  if (snow < 0.45) {
    ctx.fillStyle = '#f29ab0';
    ctx.fillRect(bx + 3, by - 6, 3, 3);
    ctx.fillRect(bx + rw * 0.55, by - 7, 3, 3);
    ctx.fillStyle = '#f7d972';
    ctx.fillRect(bx + rw * 0.3, by - 4, 3, 3);
  }

  // Warm stone threshold step
  ctx.fillStyle = '#6e6559';
  ctx.fillRect(dx - 3, py + h - 3, dw + 6, 6);
  ctx.fillStyle = '#b5a996';
  ctx.fillRect(dx - 2, py + h - 4, dw + 4, 4);

  // ---- Outdoor Signature Details from Reference Image 1 ----
  // 1) Hanging Herb-Bundle Bunting String stretching left from cottage eave
  const bStartX = px - s * 2.15;
  const bStartY = py + h * 0.24;
  const bEndX = px + w * 0.16;
  const bEndY = py + h * 0.34;
  ctx.strokeStyle = '#594230';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(bStartX, bStartY);
  ctx.quadraticCurveTo((bStartX + bEndX) * 0.5, bEndY + s * 0.5, bEndX, bEndY);
  ctx.stroke();
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    const tx = bStartX + (bEndX - bStartX) * t;
    const sway = Math.sin(timeSec * 2.1 + i) * 1.4;
    const ty =
      (1 - t) * (1 - t) * bStartY +
      2 * (1 - t) * t * (bEndY + s * 0.5) +
      t * t * bEndY;
    ctx.fillStyle = i % 3 === 0 ? '#a85f70' : i % 3 === 1 ? '#d1b57b' : '#658559';
    ctx.fillRect(tx - 1.5 + sway, ty + 1, 3, 7);
  }

  // 2) Cluster of Ceramic Dye Jars on left side (purple, cream, ochre, teal)
  const drawJar = (jx: number, jy: number, jr: number, bodyC: string, liquidC: string) => {
    ctx.fillStyle = 'rgba(20, 30, 22, 0.22)';
    ctx.beginPath();
    ctx.ellipse(jx, jy + jr * 0.7, jr * 1.05, jr * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2c22';
    ctx.beginPath();
    ctx.ellipse(jx, jy, jr + 1, jr * 1.1 + 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bodyC;
    ctx.beginPath();
    ctx.ellipse(jx, jy, jr, jr * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2e8d2';
    ctx.beginPath();
    ctx.ellipse(jx, jy - jr * 0.75, jr * 0.65, jr * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = liquidC;
    ctx.beginPath();
    ctx.ellipse(jx, jy - jr * 0.75, jr * 0.48, jr * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawJar(px - s * 2.1, py + h * 1.18, s * 0.34, '#c7b08e', '#7d5f8c');
  drawJar(px - s * 1.7, py + h * 1.48, s * 0.26, '#508078', '#d9a452');
  drawJar(px - s * 2.35, py + h * 1.56, s * 0.22, '#9e684e', '#4c7382');

  // 3) Right-side Wooden Dye Tubs filled with shimmering golden & violet water + terracotta amphora
  const drawTub = (tx: number, ty: number, tr: number, liquidC: string) => {
    ctx.fillStyle = 'rgba(20, 30, 22, 0.24)';
    ctx.beginPath();
    ctx.ellipse(tx, ty + tr * 0.55, tr * 1.08, tr * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    // Staves
    ctx.fillStyle = '#472f21';
    ctx.beginPath();
    ctx.ellipse(tx, ty + tr * 0.15, tr + 1, tr * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#875b3d';
    ctx.beginPath();
    ctx.ellipse(tx, ty, tr, tr * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();
    // Water surface inside
    ctx.fillStyle = liquidC;
    ctx.beginPath();
    ctx.ellipse(tx, ty - 2, tr * 0.78, tr * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shimmer ripple highlight
    const rip = Math.sin(timeSec * 2.5 + tx * 0.1) * 1.5;
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(tx - tr * 0.35 + rip, ty - 4, tr * 0.42, 1.5);
  };
  drawJar(px + w + s * 1.45, py + h * 1.08, s * 0.36, '#b88550', '#f0c75e');
  drawTub(px + w + s * 1.25, py + h * 1.85, s * 0.48, '#8d6c91'); // Big lavender vat!
  drawTub(px + w + s * 0.55, py + h * 1.98, s * 0.32, '#ebcb6e'); // Golden yellow tub
  drawTub(px + w + s * 0.9, py + h * 1.48, s * 0.25, '#8c698f'); // Small violet tub
  drawTub(px + w + s * 1.15, py + h * 2.38, s * 0.28, '#e6be5c'); // Lower yellow tub
}

/**
 * Draw an organic handcrafted alchemy / craft workbench matching Reference Image 1
 */
export function drawDetailedWorkbench(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  s: number
) {
  const w = s * 1.65;
  const h = s * 0.95;
  const ox = px - s * 0.3;
  // Shadow
  ctx.fillStyle = 'rgba(20, 30, 22, 0.25)';
  ctx.fillRect(ox + 2, py + h * 0.85, w - 4, 6);
  // Legs
  ctx.fillStyle = '#4f3220';
  ctx.fillRect(ox + 4, py + h * 0.52, 4, h * 0.42);
  ctx.fillRect(ox + w - 8, py + h * 0.52, 4, h * 0.42);
  // Plank tabletop
  ctx.fillStyle = '#472e1e';
  ctx.fillRect(ox, py + h * 0.14, w, h * 0.48);
  ctx.fillStyle = '#a8784e';
  ctx.fillRect(ox + 2, py + h * 0.16, w - 4, h * 0.36);
  ctx.fillStyle = '#c79869';
  ctx.fillRect(ox + 3, py + h * 0.18, w - 6, 4);
  // Colorful potions, crystal, herbs, mortar!
  ctx.fillStyle = '#5eb89b'; // Teal bottle
  ctx.fillRect(ox + 6, py + 2, 5, 7);
  ctx.fillStyle = '#d96c8c'; // Rose flask
  ctx.fillRect(ox + 14, py + 3, 4, 6);
  ctx.fillStyle = '#80d49a'; // Emerald slab
  ctx.fillRect(ox + w * 0.46, py + h * 0.24, 9, 7);
  ctx.fillStyle = '#f2ca5c'; // Gold vial
  ctx.fillRect(ox + w - 13, py + 1, 5, 8);
  ctx.fillStyle = '#a282c9'; // Lavender jar
  ctx.fillRect(ox + w - 21, py + 3, 6, 6);
}

/**
 * Draw wooden painting easel, stool, and glowing bucket matching Reference Image 1
 */
export function drawDetailedEasel(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  s: number,
  isNight: boolean
) {
  ctx.fillStyle = 'rgba(20, 30, 22, 0.22)';
  ctx.beginPath();
  ctx.ellipse(px + s * 0.5, py + s * 0.85, s * 0.44, s * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tripod legs
  ctx.strokeStyle = '#593b25';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(px + s * 0.28, py + s * 0.82);
  ctx.lineTo(px + s * 0.5, py + s * 0.12);
  ctx.lineTo(px + s * 0.72, py + s * 0.82);
  ctx.stroke();
  // Cream canvas board
  ctx.fillStyle = '#472f21';
  ctx.fillRect(px + s * 0.25, py + s * 0.2, s * 0.5, s * 0.42);
  ctx.fillStyle = '#f7efda';
  ctx.fillRect(px + s * 0.28, py + s * 0.23, s * 0.44, s * 0.36);
  // Subtle painting landscape stroke on canvas
  ctx.fillStyle = '#89bf7e';
  ctx.fillRect(px + s * 0.3, py + s * 0.45, s * 0.4, s * 0.12);
  ctx.fillStyle = '#8cc3d4';
  ctx.fillRect(px + s * 0.3, py + s * 0.26, s * 0.4, s * 0.14);
  // Tiny round stool beside easel
  ctx.fillStyle = '#6e492e';
  ctx.fillRect(px - s * 0.08, py + s * 0.62, s * 0.32, s * 0.14);
  ctx.fillStyle = '#c4a87e';
  ctx.fillRect(px - s * 0.06, py + s * 0.58, s * 0.28, s * 0.08);
  // Glowing lantern bucket
  ctx.fillStyle = isNight ? '#ffe282' : '#d6c8a8';
  ctx.fillRect(px + s * 0.74, py + s * 0.64, 6, 8);
}

/**
 * Lush rounded billowing pixel-art trees matching Reference Image 1's hand-shaded style!
 * Features dark outlines, 4-tone cel-shaded foliage puffs, gnarly trunks with roots,
 * apples, blossoms, autumn hues, and dynamic winter snow caps.
 */
export function drawLushTree(
  ctx: CanvasRenderingContext2D,
  kind: string,
  px: number,
  py: number,
  s: number,
  pal: SeasonPaletteRGB,
  snowCover: number,
  timeSec: number,
  variant: number,
  onCooldown: boolean,
  seedX: number,
  seedY: number
) {
  const sway = Math.sin(timeSec * 1.45 + seedX * 0.6 + seedY * 0.4) * 1.4;
  const cx = px + s * 0.5;

  // Dappled wide ground shadow
  ctx.fillStyle = 'rgba(20, 34, 22, 0.23)';
  ctx.beginPath();
  ctx.ellipse(cx, py + s * 0.8, s * 0.82, s * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gnarly curved bark trunk with flaring roots
  ctx.fillStyle = '#3b2518';
  ctx.fillRect(cx - s * 0.18, py + s * 0.05, s * 0.36, s * 0.72);
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.18, py + s * 0.58);
  ctx.lineTo(cx - s * 0.36, py + s * 0.82);
  ctx.lineTo(cx + s * 0.36, py + s * 0.82);
  ctx.lineTo(cx + s * 0.18, py + s * 0.58);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#6e482f';
  ctx.fillRect(cx - s * 0.13, py + s * 0.1, s * 0.26, s * 0.66);
  ctx.fillStyle = '#8c5e3f';
  ctx.fillRect(cx - s * 0.08, py + s * 0.14, s * 0.1, s * 0.56);

  let outline = pal.foliageOutline;
  let dark = pal.foliageDark;
  let main = pal.foliageMain;
  let light = pal.foliageLight;
  let highlight = pal.foliageHighlight;

  if (kind === 'tree_autumn') {
    outline = '#472515';
    dark = '#8a3e21';
    main = variant === 0 ? '#cf6f32' : '#d6523a';
    light = variant === 0 ? '#eb9d42' : '#ed864a';
    highlight = '#f7cf63';
  } else if (kind === 'tree_blossom') {
    if (snowCover > 0.5) {
      outline = '#485e61';
      dark = '#7f9fa3';
      main = '#bad4d6';
      light = '#deeeee';
      highlight = '#f5fbfb';
    } else {
      outline = '#6e3d4f';
      dark = '#b56782';
      main = '#e896b0';
      light = '#f7c4d4';
      highlight = '#ffe8ef';
    }
  } else if (kind === 'tree_pine') {
    outline = '#1e3828';
    dark = snowCover > 0.45 ? '#486b6e' : '#2d5439';
    main = snowCover > 0.45 ? '#6d9191' : '#3f734e';
    light = snowCover > 0.45 ? '#d4e8ea' : '#5e9669';
    highlight = '#f2fafc';
  }

  if (kind === 'tree_pine') {
    for (let tier = 0; tier < 3; tier++) {
      const tw = s * (1.42 - tier * 0.26);
      const topY = py - s * (0.98 - tier * 0.34);
      const botY = topY + s * 0.62;
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.moveTo(cx + sway * (0.4 + tier * 0.15), topY - 2);
      ctx.lineTo(cx - tw * 0.5 - 2, botY + 2);
      ctx.lineTo(cx + tw * 0.5 + 2, botY + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = tier === 0 ? dark : tier === 1 ? main : light;
      ctx.beginPath();
      ctx.moveTo(cx + sway * (0.4 + tier * 0.15), topY);
      ctx.lineTo(cx - tw * 0.5, botY);
      ctx.lineTo(cx + tw * 0.5, botY);
      ctx.closePath();
      ctx.fill();

      if (snowCover > 0.3) {
        ctx.fillStyle = '#eef7fa';
        ctx.beginPath();
        ctx.moveTo(cx + sway * (0.4 + tier * 0.15), topY);
        ctx.lineTo(cx - tw * 0.26, topY + s * 0.28);
        ctx.lineTo(cx + tw * 0.26, topY + s * 0.28);
        ctx.closePath();
        ctx.fill();
      }
    }
    return;
  }

  // Rounded billowing layered canopy puff clusters
  const puffs = [
    [-0.44, -0.18, 0.46],
    [0.44, -0.16, 0.44],
    [-0.28, -0.58, 0.48],
    [0.28, -0.54, 0.46],
    [0.0, -0.78, 0.5],
    [0.0, -0.25, 0.52],
  ];

  // 1. Crisp soft dark pixel outline
  ctx.fillStyle = outline;
  for (const [ox, oy, rad] of puffs) {
    ctx.beginPath();
    ctx.arc(cx + ox * s + sway * 0.45, py + oy * s, rad * s + 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // 2. Deep canopy shadow mass
  ctx.fillStyle = dark;
  for (const [ox, oy, rad] of puffs) {
    ctx.beginPath();
    ctx.arc(cx + ox * s + sway * 0.45, py + oy * s, rad * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // 3. Main vibrant mid-tone clusters
  ctx.fillStyle = main;
  for (const [ox, oy, rad] of puffs) {
    ctx.beginPath();
    ctx.arc(cx + ox * s + sway * 0.52, py + (oy - 0.08) * s, rad * s * 0.88, 0, Math.PI * 2);
    ctx.fill();
  }
  // 4. Sunlit top-left highlights (or snow pillows in Winter!)
  ctx.fillStyle = snowCover > 0.4 ? '#e8f4f7' : light;
  const hiPuffs = [
    [-0.26, -0.66, 0.3],
    [0.02, -0.86, 0.32],
    [0.28, -0.58, 0.25],
    [-0.4, -0.28, 0.24],
  ];
  for (const [ox, oy, rad] of hiPuffs) {
    ctx.beginPath();
    ctx.arc(cx + ox * s + sway * 0.58, py + oy * s, rad * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = snowCover > 0.35 ? '#ffffff' : highlight;
  ctx.beginPath();
  ctx.arc(cx - 0.08 * s + sway * 0.65, py - 0.94 * s, s * 0.19, 0, Math.PI * 2);
  ctx.fill();

  // Ripe red apples on orchard apple trees
  if (kind === 'tree_apple' && !onCooldown) {
    const apples: [number, number][] = [
      [-0.28, -0.24],
      [0.26, -0.4],
      [0.06, -0.14],
      [-0.08, -0.62],
    ];
    for (const [ax, ay] of apples) {
      ctx.fillStyle = '#471a1a';
      ctx.fillRect(cx + ax * s + sway * 0.5 - 0.5, py + ay * s - 0.5, 5, 5);
      ctx.fillStyle = '#e64c43';
      ctx.fillRect(cx + ax * s + sway * 0.5, py + ay * s, 4, 4);
      ctx.fillStyle = '#ff9985';
      ctx.fillRect(cx + ax * s + sway * 0.5, py + ay * s, 2, 2);
    }
  }
}

/**
 * Draw the stunning warm timber-framed cottage interior directly honoring Reference Image 2:
 * - Mahogany outer frame with square corner beam joints
 * - Cream plaster wall with arched timber ribs & wainscoting
 * - Two arched wooden windows with tied scalloped blush-pink curtains showing live weather/season!
 * - Authentic herringbone parquet wood flooring (plus theme variations)
 * - Ornate layered woven rugs, aquarium chest, pink-teapot kitchen counter, wood-burning stove,
 *   four-poster bed, dining table with bread & cake, bookshelves, globe, bonsai, glowing lamps!
 */
let cachedHerringboneCanvas: HTMLCanvasElement | null = null;
function getHerringbonePattern(
  ctx: CanvasRenderingContext2D,
  base: string,
  mid: string,
  hi: string,
  seam: string
): CanvasPattern | null {
  if (!cachedHerringboneCanvas) {
    cachedHerringboneCanvas = document.createElement('canvas');
    cachedHerringboneCanvas.width = 48;
    cachedHerringboneCanvas.height = 48;
  }
  const pc = cachedHerringboneCanvas.getContext('2d');
  if (!pc) return null;

  pc.fillStyle = seam;
  pc.fillRect(0, 0, 48, 48);

  // Rotate a crisp chevron herringbone plank grid at 45 degrees inside the 48x48 seamless tile
  pc.save();
  pc.fillStyle = mid;
  pc.fillRect(0, 0, 48, 48);
  const tones = [base, hi, mid, base, mid, hi];

  // Classic diagonal V-chevron herringbone parquet (matches Ref 2!)
  const colW = 12;
  const stepH = 8;
  for (let col = 0; col < 4; col++) {
    const x0 = col * colW;
    const isUp = col % 2 === 0;
    for (let row = -2; row < 8; row++) {
      const y0 = row * stepH;
      const tone = tones[(col * 3 + row + 12) % tones.length];
      pc.beginPath();
      if (isUp) {
        pc.moveTo(x0, y0 + 6);
        pc.lineTo(x0 + colW, y0);
        pc.lineTo(x0 + colW, y0 + stepH);
        pc.lineTo(x0, y0 + stepH + 6);
      } else {
        pc.moveTo(x0, y0);
        pc.lineTo(x0 + colW, y0 + 6);
        pc.lineTo(x0 + colW, y0 + stepH + 6);
        pc.lineTo(x0, y0 + stepH);
      }
      pc.closePath();
      pc.fillStyle = tone;
      pc.fill();
      pc.strokeStyle = seam;
      pc.lineWidth = 1;
      pc.stroke();
      // Subtle wood grain highlight line along plank center
      pc.strokeStyle = 'rgba(255, 224, 198, 0.14)';
      pc.beginPath();
      if (isUp) {
        pc.moveTo(x0 + 2, y0 + 7);
        pc.lineTo(x0 + colW - 2, y0 + 3);
      } else {
        pc.moveTo(x0 + 2, y0 + 3);
        pc.lineTo(x0 + colW - 2, y0 + 7);
      }
      pc.stroke();
    }
  }
  pc.restore();

  return ctx.createPattern(cachedHerringboneCanvas, 'repeat');
}

export function drawCottageInteriorShell(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  s: number,
  houseStyle: HouseStyle,
  season: Season,
  weather: Weather,
  isNight: boolean,
  isEvening: boolean,
  timeSec: number
) {
  const roomW = COTTAGE_WIDTH * s;
  const roomH = COTTAGE_HEIGHT * s;

  // Deep cozy surround shadow
  ctx.fillStyle = '#17100e';
  ctx.fillRect(originX - 20, originY - 20, roomW + 40, roomH + 40);

  // Outer carved mahogany beam frame with crisp dark border (Signature Ref 2 frame!)
  ctx.fillStyle = '#1e120e';
  ctx.fillRect(originX - 13, originY - 13, roomW + 26, roomH + 26);
  ctx.fillStyle = '#472c23';
  ctx.fillRect(originX - 11, originY - 11, roomW + 22, roomH + 22);
  ctx.fillStyle = '#6e473a';
  ctx.fillRect(originX - 9, originY - 9, roomW + 18, roomH + 18);
  ctx.fillStyle = '#8b5c4b';
  ctx.fillRect(originX - 8, originY - 8, roomW + 16, 3);
  // Inner recessed dark wood shadow rim around the room cavity
  ctx.fillStyle = '#261712';
  ctx.fillRect(originX - 1, originY - 1, roomW + 2, roomH + 2);

  // Square corner & mid-beam timber joinery caps (matching Ref 2!)
  const joineryBlocks = [
    [originX - 13, originY - 13, 14, 14],
    [originX + roomW - 1, originY - 13, 14, 14],
    [originX - 13, originY + roomH - 1, 14, 14],
    [originX + roomW - 1, originY + roomH - 1, 14, 14],
    [originX + roomW * 0.25 - 4, originY - 12, 8, 9],
    [originX + roomW * 0.75 - 4, originY - 12, 8, 9],
    [originX - 12, originY + roomH * 0.48, 9, 8],
    [originX + roomW + 3, originY + roomH * 0.48, 9, 8],
  ];
  for (const [bx, by, bw, bh] of joineryBlocks) {
    ctx.fillStyle = '#261611';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#5c3a2f';
    ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
    ctx.fillStyle = '#9e6f5c';
    ctx.fillRect(bx + 2, by + 2, bw - 4, Math.max(2, bh * 0.3));
  }

  // ---- Flooring: True Diagonal Chevron Herringbone Parquet Wood (Ref 2!) ----
  const floorX = originX + s * 0.35;
  const floorY = originY + s * 2.05;
  const floorW = roomW - s * 0.7;
  const floorH = roomH - s * 2.4;

  // Interior timber wall edging along left/right/bottom
  ctx.fillStyle = '#472c23';
  ctx.fillRect(originX, originY + s * 0.2, roomW, roomH - s * 0.2);
  ctx.fillStyle = '#633e32';
  ctx.fillRect(originX + 2, originY + s * 0.2, floorX - originX - 2, roomH - s * 0.2);
  ctx.fillRect(floorX + floorW, originY + s * 0.2, originX + roomW - (floorX + floorW) - 2, roomH - s * 0.2);

  const palettes: Record<string, [string, string, string, string]> = {
    oak_herringbone: ['#8e5d4b', '#7a4e3e', '#9e6b57', '#4a2e25'],
    moss_stone: ['#6d856f', '#607561', '#7d967f', '#3d4f3f'],
    checker_cream: ['#e3d7be', '#cbbba0', '#f0e6d2', '#9c8b70'],
    cedar_plank: ['#99684b', '#875a3f', '#ad7857', '#543525'],
  };
  const [fA, fB, fHi, fSeam] = palettes[houseStyle.floorTheme] ?? palettes.oak_herringbone;

  if (houseStyle.floorTheme === 'oak_herringbone' || !houseStyle.floorTheme) {
    const pattern = getHerringbonePattern(ctx, fA, fB, fHi, fSeam);
    ctx.fillStyle = pattern ?? fB;
    ctx.fillRect(floorX, floorY, floorW, floorH);
  } else {
    for (let y = 2; y < COTTAGE_HEIGHT - 1; y++) {
      for (let x = 1; x < COTTAGE_WIDTH - 1; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? fA : fHi;
        ctx.fillRect(originX + x * s, originY + y * s, s, s);
        ctx.strokeStyle = fSeam;
        ctx.lineWidth = 1;
        ctx.strokeRect(originX + x * s, originY + y * s, s, s);
      }
    }
  }

  // Subtle ambient vignette shadows along edges of room floor
  ctx.fillStyle = 'rgba(26, 14, 10, 0.34)';
  ctx.fillRect(floorX, floorY, floorW, 6);
  ctx.fillStyle = 'rgba(26, 14, 10, 0.16)';
  ctx.fillRect(floorX, floorY, 5, floorH);
  ctx.fillRect(floorX + floorW - 5, floorY, 5, floorH);

  // ---- North Plaster Wall with Outlined Arched Timber Ribs ----
  const wallColors: Record<string, string> = {
    warm_plaster: '#f2e6cf',
    sage_timber: '#dce6d5',
    autumn_brick: '#e6c9b3',
    sky_panel: '#e1ebf0',
  };
  const wallTop = originY + s * 0.25;
  const wallH = s * 1.82;
  ctx.fillStyle = wallColors[houseStyle.wallTheme] ?? '#f2e6cf';
  ctx.fillRect(floorX, wallTop, floorW, wallH);
  // Subtle lower wall warm shadow
  ctx.fillStyle = 'rgba(130, 94, 68, 0.12)';
  ctx.fillRect(floorX, wallTop + wallH * 0.55, floorW, wallH * 0.45);

  // Graceful arched timber ribs dividing the north wall into 4 cozy bays (Ref 2!)
  const segW = floorW / 4;
  for (let bx = 0; bx < 4; bx++) {
    const ax = floorX + bx * segW;
    // Outer dark ink outline
    ctx.strokeStyle = '#331e17';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(ax, wallTop + wallH - 3);
    ctx.lineTo(ax, wallTop + s * 0.48);
    ctx.quadraticCurveTo(ax + segW * 0.5, wallTop - 2, ax + segW, wallTop + s * 0.48);
    ctx.lineTo(ax + segW, wallTop + wallH - 3);
    ctx.stroke();

    // Inner warm mahogany timber beam
    ctx.strokeStyle = '#754d3d';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Highlight rim
    ctx.strokeStyle = '#996a56';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ax + 1, wallTop + s * 0.46);
    ctx.quadraticCurveTo(ax + segW * 0.5, wallTop, ax + segW - 1, wallTop + s * 0.46);
    ctx.stroke();
  }

  // Carved wooden wainscoting strip at base of wall
  ctx.fillStyle = '#331e17';
  ctx.fillRect(floorX, originY + s * 1.84, floorW, s * 0.24);
  ctx.fillStyle = '#6b4538';
  ctx.fillRect(floorX, originY + s * 1.86, floorW, s * 0.19);
  ctx.fillStyle = '#996a56';
  ctx.fillRect(floorX, originY + s * 1.86, floorW, 1.5);

  // ---- Two Arched Wooden Windows with Scalloped Blush-Pink Curtains & LIVE Weather! ----
  [3.9, 10.6].forEach((wx, idx) => {
    const winX = originX + wx * s;
    const winY = originY + s * 0.56;
    const winW = s * 1.48;
    const winH = s * 1.02;

    // Live sky matching actual season, time, and weather (crisp dark dusk/night for cozy contrast!)
    const sky = isNight
      ? '#1d2b4f'
      : isEvening
      ? weather === 'Snowy' || season === 'Winter'
        ? '#3b5175'
        : '#5e4b70'
      : weather === 'Stormy'
      ? '#495b6e'
      : season === 'Winter'
      ? '#8ab8d4'
      : season === 'Autumn'
      ? '#c99b6a'
      : '#85cbe6';

    // Dark pixel outline + warm wood frame + sill
    ctx.fillStyle = '#2d1a14';
    ctx.fillRect(winX - 3, winY - 3, winW + 6, winH + 7);
    ctx.fillStyle = '#8a5943';
    ctx.fillRect(winX - 2, winY - 2, winW + 4, winH + 4);
    ctx.fillStyle = sky;
    ctx.fillRect(winX, winY, winW, winH);

    // Subtle distant snow/pine horizon inside lower third of window
    if (season === 'Winter' || weather === 'Snowy') {
      ctx.fillStyle = isNight || isEvening ? '#8aa4bf' : '#e6f3fa';
      ctx.fillRect(winX, winY + winH * 0.72, winW, winH * 0.28);
    }

    // Live tiny weather particles drifting outside window glass!
    if (weather === 'Snowy' || season === 'Winter') {
      ctx.fillStyle = '#f2fbff';
      for (let i = 0; i < 6; i++) {
        const fx = winX + ((i * 9 + idx * 7 + timeSec * 7) % (winW - 3)) + 1.5;
        const fy = winY + ((i * 6 + idx * 4 + timeSec * 11) % (winH - 3)) + 1.5;
        ctx.fillRect(Math.round(fx), Math.round(fy), i % 3 === 0 ? 2 : 1.5, i % 3 === 0 ? 2 : 1.5);
      }
    } else if (season === 'Autumn') {
      ctx.fillStyle = '#f08d43';
      for (let i = 0; i < 4; i++) {
        const fx = winX + ((i * 11 + timeSec * 8) % (winW - 4)) + 2;
        const fy = winY + ((i * 7 + timeSec * 9) % (winH - 4)) + 2;
        ctx.fillRect(fx, fy, 2, 1.5);
      }
    } else if (weather === 'Rainy' || weather === 'Stormy') {
      ctx.fillStyle = 'rgba(205, 232, 250, 0.8)';
      for (let i = 0; i < 6; i++) {
        const fx = winX + ((i * 7 + idx * 5) % (winW - 4)) + 2;
        const fy = winY + ((i * 9 + timeSec * 42) % (winH - 5)) + 1;
        ctx.fillRect(fx, fy, 1, 4);
      }
    }
    if (isNight || isEvening) {
      ctx.fillStyle = '#fff3b8';
      ctx.fillRect(winX + winW * 0.28, winY + winH * 0.22, 1.5, 1.5);
      ctx.fillRect(winX + winW * 0.72, winY + winH * 0.32, 2, 2);
    }

    // Window crossbars & wood sill highlight
    ctx.fillStyle = '#472c21';
    ctx.fillRect(winX + winW * 0.48 - 1, winY, 3, winH);
    ctx.fillRect(winX, winY + winH * 0.5 - 1, winW, 3);
    ctx.fillStyle = '#a8745a';
    ctx.fillRect(winX + winW * 0.48, winY, 1, winH);
    ctx.fillRect(winX - 4, winY + winH + 1, winW + 8, 3);

    // Sculpted blush-pink tied scalloped curtains with dark pixel outline (Ref 2!)
    ctx.fillStyle = '#5e3638';
    ctx.fillRect(winX - 5, winY - 4, winW + 10, 9);
    ctx.fillRect(winX - 5, winY + 2, 9, winH * 0.84);
    ctx.fillRect(winX + winW - 4, winY + 2, 9, winH * 0.84);

    ctx.fillStyle = '#f2bcc0';
    ctx.fillRect(winX - 4, winY - 3, winW + 8, 7);
    ctx.fillRect(winX - 4, winY + 2, 7, winH * 0.8);
    ctx.fillRect(winX + winW - 3, winY + 2, 7, winH * 0.8);

    // Soft blush drape shading + scalloped hem + tie-backs
    ctx.fillStyle = '#d98f96';
    ctx.fillRect(winX - 4, winY + 2, winW + 8, 2);
    ctx.fillRect(winX - 4, winY + winH * 0.44, 7, 2.5);
    ctx.fillRect(winX + winW - 3, winY + winH * 0.44, 7, 2.5);
    ctx.fillStyle = '#fce0e2';
    ctx.fillRect(winX - 2, winY + 6, 2, winH * 0.34);
    ctx.fillRect(winX + winW - 1, winY + 6, 2, winH * 0.34);
  });

  // ---- Ornate Patterned Woven Rugs (Signature Ref 2 cozy floor tapestry!) ----
  const drawOrnateRug = (
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    base: string,
    outer: string,
    border: string,
    accent: string
  ) => {
    const x = Math.round(originX + rx * s);
    const y = Math.round(originY + ry * s);
    const w = Math.round(rw * s);
    const h = Math.round(rh * s);

    ctx.fillStyle = outer;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = base;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = border;
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    ctx.fillStyle = base;
    ctx.fillRect(x + 7, y + 7, w - 14, h - 14);

    // Tiny woven side fringes / corner floral rosettes
    ctx.fillStyle = accent;
    const cornerOff = 4;
    ctx.fillRect(x + cornerOff, y + cornerOff, 4, 4);
    ctx.fillRect(x + w - cornerOff - 4, y + cornerOff, 4, 4);
    ctx.fillRect(x + cornerOff, y + h - cornerOff - 4, 4, 4);
    ctx.fillRect(x + w - cornerOff - 4, y + h - cornerOff - 4, 4, 4);

    // Subtle botanical diamond tapestry pattern inside rug
    const cx = x + Math.floor(w * 0.5);
    const cy = y + Math.floor(h * 0.5);
    ctx.fillStyle = border;
    ctx.fillRect(cx - 8, cy - 2, 16, 4);
    ctx.fillRect(cx - 2, cy - 8, 4, 16);
    ctx.fillStyle = accent;
    ctx.fillRect(cx - 4, cy - 4, 8, 8);
    ctx.fillStyle = base;
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
  };

  // Cream botanical rug under bed (NW) with leaf-vein stripes
  drawOrnateRug(1.3, 2.8, 4.3, 4.2, '#f0e5ce', '#a89678', '#d6c3a1', '#e0b875');
  // Leaf-print dashes on NW cream rug
  ctx.fillStyle = '#d1be9b';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(originX + 1.8 * s, originY + (3.6 + i * 0.72) * s, s * 0.75, 2);
    ctx.fillRect(originX + 4.3 * s, originY + (3.6 + i * 0.72) * s, s * 0.75, 2);
  }
  // Ornate teal tapestry carpet under sofa (SW)
  drawOrnateRug(1.5, 8.0, 3.6, 2.7, '#4c8573', '#2d5247', '#7ab09a', '#e0b35c');
  // Mint floral dining runner (Center)
  drawOrnateRug(6.2, 5.5, 3.6, 2.8, '#b9cfb2', '#6b8f68', '#8eb088', '#e6a8b0');
  // Deep forest reading rug (SE)
  drawOrnateRug(11.1, 9.2, 3.6, 2.9, '#4c7055', '#314a37', '#6c9172', '#b5cca8');

  // Round warm cream medallion stove rug (NE)
  ctx.fillStyle = '#b09a78';
  ctx.beginPath();
  ctx.ellipse(originX + 12.1 * s, originY + 4.3 * s, s * 1.48, s * 1.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ede2ca';
  ctx.beginPath();
  ctx.ellipse(originX + 12.1 * s, originY + 4.3 * s, s * 1.32, s * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d6c2a0';
  ctx.beginPath();
  ctx.ellipse(originX + 12.1 * s, originY + 4.3 * s, s * 0.72, s * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5ecd9';
  ctx.beginPath();
  ctx.ellipse(originX + 12.1 * s, originY + 4.3 * s, s * 0.46, s * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---- Cozy Wall Shelves with Jars & Tiny Potted Plants (Ref 2!) ----
  // Center apothecary shelf
  ctx.fillStyle = '#331e17';
  ctx.fillRect(originX + 6.45 * s - 1, originY + s * 0.76 - 1, s * 1.5 + 2, 5);
  ctx.fillStyle = '#734a34';
  ctx.fillRect(originX + 6.45 * s, originY + s * 0.76, s * 1.5, 3);
  ctx.fillStyle = '#2d4a59';
  ctx.fillRect(originX + 6.6 * s - 1, originY + s * 0.45 - 1, 7, 10);
  ctx.fillStyle = '#5eb8d6';
  ctx.fillRect(originX + 6.6 * s, originY + s * 0.45, 5, 8);
  ctx.fillStyle = '#b8ebfa';
  ctx.fillRect(originX + 6.6 * s + 1, originY + s * 0.48, 2, 4);
  ctx.fillStyle = '#634334';
  ctx.fillRect(originX + 7.1 * s - 1, originY + s * 0.5 - 1, 6, 8);
  ctx.fillStyle = '#f0e7d8';
  ctx.fillRect(originX + 7.1 * s, originY + s * 0.5, 4, 6);
  ctx.fillStyle = '#472c21';
  ctx.fillRect(originX + 7.52 * s, originY + s * 0.48, 5, 7);
  ctx.fillStyle = '#cf6d55';
  ctx.fillRect(originX + 7.52 * s + 1, originY + s * 0.48 + 1, 3, 5);

  // Small left wall herb shelf
  ctx.fillStyle = '#331e17';
  ctx.fillRect(originX + 1.0 * s - 1, originY + s * 1.06 - 1, s * 1.2 + 2, 5);
  ctx.fillStyle = '#734a34';
  ctx.fillRect(originX + 1.0 * s, originY + s * 1.06, s * 1.2, 3);
  ctx.fillStyle = '#b86246';
  ctx.fillRect(originX + 1.18 * s, originY + s * 0.84, 6, 6);
  ctx.fillStyle = '#5d9c61';
  ctx.fillRect(originX + 1.12 * s, originY + s * 0.68, 9, 5);
  ctx.fillStyle = '#7f9eb5';
  ctx.fillRect(originX + 1.62 * s, originY + s * 0.82, 5, 7);

  // ---- Floral Welcome Door Mat & Recessed Exit Threshold Beam ----
  ctx.fillStyle = '#241510';
  ctx.fillRect(originX + 6.7 * s, originY + roomH - 8, s * 2.6, 22);
  ctx.fillStyle = '#6e473a';
  ctx.fillRect(originX + 6.8 * s, originY + roomH - 6, s * 2.4, 18);
  ctx.fillStyle = '#8b5c4b';
  ctx.fillRect(originX + 6.9 * s, originY + roomH - 5, s * 2.2, 3);
  // Cream floral welcome mat
  ctx.fillStyle = '#8a7a5f';
  ctx.fillRect(originX + 7.12 * s, originY + (COTTAGE_HEIGHT - 1.32) * s, s * 1.76, s * 0.88);
  ctx.fillStyle = '#f2ead7';
  ctx.fillRect(originX + 7.2 * s, originY + (COTTAGE_HEIGHT - 1.24) * s, s * 1.6, s * 0.72);
  ctx.fillStyle = '#d9c5a0';
  ctx.fillRect(originX + 7.36 * s, originY + (COTTAGE_HEIGHT - 1.08) * s, s * 1.28, s * 0.4);
  ctx.fillStyle = '#f0c85b';
  ctx.fillRect(originX + 7.92 * s, originY + (COTTAGE_HEIGHT - 0.96) * s, 4, 4);
}

/**
 * Draw richly handcrafted pixel-art furniture matching Reference Image 2!
 */
export function drawInteriorLighting(
  ctx: CanvasRenderingContext2D,
  items: PlacedFurniture[],
  originX: number,
  originY: number,
  s: number,
  isNight: boolean,
  isEvening: boolean,
  timeSec: number
) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const item of items) {
    const def = FURNITURE[item.furnitureId];
    if (!def?.lightRadius) continue;
    const wTiles = item.rotation % 2 === 1 && def.rotatable ? def.height : def.width;
    const hTiles = item.rotation % 2 === 1 && def.rotatable ? def.width : def.height;
    const cx = originX + (item.x + wTiles * 0.5) * s;
    const cy = originY + (item.y + (def.id === 'floor_lamp' ? 0.15 : 0.45) * hTiles) * s;
    const pulse = 1 + Math.sin(timeSec * (def.id === 'stove' ? 7.5 : 2.8) + item.x * 1.7) * 0.05;
    const radius = def.lightRadius * s * 0.92 * pulse;
    const strength = isNight ? 0.42 : isEvening ? 0.3 : 0.16;

    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
    if (def.id === 'stove') {
      grad.addColorStop(0, `rgba(255, 198, 108, ${strength * 1.15})`);
      grad.addColorStop(0.45, `rgba(242, 138, 66, ${strength * 0.48})`);
      grad.addColorStop(1, 'rgba(242, 138, 66, 0)');
    } else {
      grad.addColorStop(0, `rgba(255, 236, 170, ${strength})`);
      grad.addColorStop(0.5, `rgba(255, 200, 110, ${strength * 0.38})`);
      grad.addColorStop(1, 'rgba(255, 190, 95, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDetailedFurniture(
  ctx: CanvasRenderingContext2D,
  item: PlacedFurniture,
  px: number,
  py: number,
  s: number,
  isNight: boolean,
  timeSec: number,
  alpha = 1
) {
  const def = FURNITURE[item.furnitureId];
  if (!def) return;
  const wTiles = item.rotation % 2 === 1 && def.rotatable ? def.height : def.width;
  const hTiles = item.rotation % 2 === 1 && def.rotatable ? def.width : def.height;
  const w = wTiles * s;
  const h = hTiles * s;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Soft outdoor lantern halo (indoor lights use drawInteriorLighting smooth radial pass)
  if (def.lightRadius && item.scene !== 'cottage' && isNight) {
    const pulse = 1 + Math.sin(timeSec * 3.1 + item.x) * 0.06;
    const rad = def.lightRadius * s * 0.8 * pulse;
    const g = ctx.createRadialGradient(px + w * 0.5, py + h * 0.45, 2, px + w * 0.5, py + h * 0.45, rad);
    g.addColorStop(0, 'rgba(255, 224, 130, 0.32)');
    g.addColorStop(1, 'rgba(255, 210, 100, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px + w * 0.5, py + h * 0.45, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  if (def.id === 'leaf_rug') {
    // Ornate woven leaf tapestry mat
    ctx.fillStyle = '#3d5c45';
    ctx.fillRect(px + 2, py + 2, w - 4, h - 4);
    ctx.fillStyle = '#6c9170';
    ctx.fillRect(px + 4, py + 4, w - 8, h - 8);
    ctx.fillStyle = '#b5ccb0';
    ctx.fillRect(px + 7, py + 7, w - 14, h - 14);
    ctx.fillStyle = '#6c9170';
    ctx.fillRect(px + 9, py + 9, w - 18, h - 18);
    ctx.fillStyle = '#d9b56c';
    ctx.fillRect(px + w * 0.5 - 3, py + h * 0.5 - 3, 6, 6);
    ctx.restore();
    return;
  }

  if (def.solid) {
    ctx.fillStyle = 'rgba(20, 12, 8, 0.28)';
    ctx.fillRect(px + 2, py + h - 3, w - 4, 5);
  }

  if (def.id === 'bed') {
    // Four-poster carved wooden bed with striped forest/gold quilt & ornate headboard (Ref 2!)
    ctx.fillStyle = '#261611';
    ctx.fillRect(px, py - 2, w, h + 2);
    ctx.fillStyle = '#5c3a29';
    ctx.fillRect(px + 2, py, w - 4, h - 2);
    ctx.fillStyle = '#80523c';
    ctx.fillRect(px + 3, py + 1, w - 6, 8);
    // Four turned mahogany posts with brass finials
    const posts = [
      [px + 1, py - 3],
      [px + w - 7, py - 3],
      [px + 1, py + h - 7],
      [px + w - 7, py + h - 7],
    ];
    for (const [bx, by] of posts) {
      ctx.fillStyle = '#261611';
      ctx.fillRect(bx, by, 6, 7);
      ctx.fillStyle = '#c9a155';
      ctx.fillRect(bx + 1, by + 1, 4, 3);
    }
    // Crisp linen sheet + plump forest-green pillows
    ctx.fillStyle = '#efe6d0';
    ctx.fillRect(px + 4, py + 9, w - 8, 12);
    ctx.fillStyle = '#2b473a';
    ctx.fillRect(px + 6, py + 10, w * 0.38, 10);
    ctx.fillRect(px + w * 0.52, py + 10, w * 0.38, 10);
    ctx.fillStyle = '#568c71';
    ctx.fillRect(px + 7, py + 11, w * 0.38 - 2, 7);
    ctx.fillRect(px + w * 0.52 + 1, py + 11, w * 0.38 - 2, 7);
    // Striped cozy quilt with warm fold highlight
    ctx.fillStyle = '#335c47';
    ctx.fillRect(px + 4, py + 20, w - 8, h - 24);
    ctx.fillStyle = '#e8c45f';
    ctx.fillRect(px + 4, py + 23, w - 8, 4);
    ctx.fillStyle = '#bf5c4b';
    ctx.fillRect(px + 4, py + 29, w - 8, 3);
    ctx.fillStyle = '#6ea885';
    ctx.fillRect(px + 4, py + 34, w - 8, 4);
    ctx.fillStyle = '#2b4d3c';
    ctx.fillRect(px + 4, py + h - 8, w - 8, 4);
    ctx.restore();
    return;
  }

  if (def.id === 'stove') {
    // Cast-iron wood-burning stove with tall chimney pipe, iron grate & pink teapot! (Ref 2!)
    // Rising stovepipe
    ctx.fillStyle = '#1b1f26';
    ctx.fillRect(px + w * 0.34, py - 14, w * 0.32, 18);
    ctx.fillStyle = '#47505c';
    ctx.fillRect(px + w * 0.34 + 2, py - 13, w * 0.32 - 4, 16);
    ctx.fillStyle = '#6b7687';
    ctx.fillRect(px + w * 0.34 + 3, py - 13, 3, 15);
    // Main stove body
    ctx.fillStyle = '#1b1f26';
    ctx.fillRect(px + 3, py + 2, w - 6, h - 2);
    ctx.fillStyle = '#3a424d';
    ctx.fillRect(px + 5, py + 4, w - 10, h - 6);
    ctx.fillStyle = '#566170';
    ctx.fillRect(px + 5, py + 4, w - 10, 4);
    // Stove legs
    ctx.fillStyle = '#1b1f26';
    ctx.fillRect(px + 5, py + h - 2, 4, 3);
    ctx.fillRect(px + w - 9, py + h - 2, 4, 3);
    // Flickering fire grate with cast-iron bars
    const flicker = Math.sin(timeSec * 12) > 0 ? '#ffd873' : '#f28c38';
    ctx.fillStyle = '#73291f';
    ctx.fillRect(px + 8, py + h * 0.5, w - 16, h * 0.3);
    ctx.fillStyle = '#d95738';
    ctx.fillRect(px + 9, py + h * 0.53, w - 18, h * 0.24);
    ctx.fillStyle = flicker;
    ctx.fillRect(px + 10, py + h * 0.58, w - 20, h * 0.16);
    ctx.fillStyle = '#242930';
    ctx.fillRect(px + w * 0.38, py + h * 0.5, 1.5, h * 0.3);
    ctx.fillRect(px + w * 0.62, py + h * 0.5, 1.5, h * 0.3);
    // Cute simmering magenta-pink teapot on stovetop!
    ctx.fillStyle = '#5e2336';
    ctx.fillRect(px + 5, py - 1, 9, 7);
    ctx.fillStyle = '#e8688f';
    ctx.fillRect(px + 6, py, 7, 5);
    ctx.fillStyle = '#ffadc5';
    ctx.fillRect(px + 7, py + 1, 2, 2);
    ctx.restore();
    return;
  }

  if (def.id === 'dining_table') {
    // 4 cute sage-green upholstered stools flanking the banquet table (Ref 2!)
    const stools = [
      [px - 7, py + h * 0.18],
      [px - 7, py + h * 0.56],
      [px + w - 1, py + h * 0.18],
      [px + w - 1, py + h * 0.56],
    ];
    for (const [sx, sy] of stools) {
      ctx.fillStyle = '#2b3d33';
      ctx.fillRect(sx, sy, 8, 9);
      ctx.fillStyle = '#6da182';
      ctx.fillRect(sx + 1, sy + 1, 6, 6);
      ctx.fillStyle = '#99c9a9';
      ctx.fillRect(sx + 2, sy + 1, 4, 2);
    }
    // Carved oak table outline & scalloped cream cloth
    ctx.fillStyle = '#331f16';
    ctx.fillRect(px + 1, py + 1, w - 2, h - 1);
    ctx.fillStyle = '#734a31';
    ctx.fillRect(px + 3, py + h - 7, 4, 7);
    ctx.fillRect(px + w - 7, py + h - 7, 4, 7);
    ctx.fillStyle = '#f5ecd6';
    ctx.fillRect(px + 2, py + 2, w - 4, h - 8);
    // Scalloped drape along front edge
    ctx.fillStyle = '#d9cab0';
    ctx.fillRect(px + 2, py + h - 8, w - 4, 4);
    ctx.fillStyle = '#f5ecd6';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(px + 4 + i * ((w - 8) / 4), py + h - 6, 5, 3);
    }
    // Wicker bread basket with golden loaves
    ctx.fillStyle = '#4f321c';
    ctx.fillRect(px + w * 0.13, py + h * 0.16, 13, 9);
    ctx.fillStyle = '#a8703b';
    ctx.fillRect(px + w * 0.13 + 1, py + h * 0.16 + 1, 11, 7);
    ctx.fillStyle = '#e8b361';
    ctx.fillRect(px + w * 0.16, py + h * 0.19, 8, 4);
    // Steaming teacup + frosted pink berry cake plate!
    ctx.fillStyle = '#91877b';
    ctx.fillRect(px + w * 0.56, py + h * 0.2, 8, 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + w * 0.56 + 1, py + h * 0.2 + 1, 6, 5);
    ctx.fillStyle = '#7a4452';
    ctx.fillRect(px + w * 0.44, py + h * 0.5, 13, 9);
    ctx.fillStyle = '#f7e6ea';
    ctx.fillRect(px + w * 0.44 + 1, py + h * 0.5 + 1, 11, 7);
    ctx.fillStyle = '#f28da4';
    ctx.fillRect(px + w * 0.44 + 3, py + h * 0.5 + 2, 7, 5);
    ctx.fillStyle = '#d93d54';
    ctx.fillRect(px + w * 0.44 + 6, py + h * 0.5 + 3, 2, 2);
    ctx.restore();
    return;
  }

  if (def.id === 'bookshelf') {
    ctx.fillStyle = '#261611';
    ctx.fillRect(px + 1, py - 8, w - 2, h + 8);
    ctx.fillStyle = '#6e4532';
    ctx.fillRect(px + 3, py - 6, w - 6, h + 4);
    ctx.fillStyle = '#96644a';
    ctx.fillRect(px + 3, py - 6, w - 6, 2);
    const colors = ['#d95f52', '#5ea373', '#e0b34c', '#638bc4', '#a370b5', '#e08e45'];
    for (let shelf = 0; shelf < 3; shelf++) {
      const sy = py - 2 + shelf * 9;
      ctx.fillStyle = '#331e16';
      ctx.fillRect(px + 5, sy, w - 10, 7);
      for (let b = 0; b < 4; b++) {
        const bh = 5 + ((shelf + b) % 2);
        ctx.fillStyle = colors[(shelf * 3 + b) % colors.length];
        ctx.fillRect(px + 6 + b * 4.5, sy + (7 - bh), 3.5, bh);
      }
    }
    // Terracotta potted plant & tiny blue ceramic jar on top!
    ctx.fillStyle = '#3d241b';
    ctx.fillRect(px + w * 0.5 - 1, py - 14, 8, 6);
    ctx.fillStyle = '#c47047';
    ctx.fillRect(px + w * 0.5, py - 13, 6, 5);
    ctx.fillStyle = '#5da35e';
    ctx.fillRect(px + w * 0.45, py - 17, 10, 5);
    ctx.fillStyle = '#73c2d9';
    ctx.fillRect(px + 5, py - 13, 5, 5);
    ctx.restore();
    return;
  }

  if (def.id === 'sofa') {
    // Plush rounded mustard-gold loveseat sofa with dark outline & armrests (Ref 2 SW!)
    ctx.fillStyle = '#3b2613';
    ctx.fillRect(px + 1, py + 1, w - 2, h - 2);
    ctx.fillStyle = '#b8822e';
    ctx.fillRect(px + 3, py + 3, w - 6, h - 6);
    // Backrest & plump armrests
    ctx.fillStyle = '#e8b84f';
    ctx.fillRect(px + 4, py + 4, w - 8, h * 0.45);
    ctx.fillRect(px + 3, py + 6, 5, h - 10);
    ctx.fillRect(px + w - 8, py + 6, 5, h - 10);
    // Seat cushions
    ctx.fillStyle = '#f5d273';
    ctx.fillRect(px + 8, py + h * 0.42, w * 0.5 - 9, h * 0.44);
    ctx.fillRect(px + w * 0.5 + 1, py + h * 0.42, w * 0.5 - 9, h * 0.44);
    ctx.fillStyle = '#fae4a2';
    ctx.fillRect(px + 10, py + 5, w - 20, 3);
    ctx.restore();
    return;
  }

  if (def.id === 'armchair') {
    // Scalloped emerald-teal plush reading armchair (Ref 2!)
    ctx.fillStyle = '#1f332c';
    ctx.fillRect(px + 3, py + 2, w - 6, h - 4);
    ctx.fillStyle = '#3d7060';
    ctx.fillRect(px + 5, py + 4, w - 10, h - 8);
    ctx.fillStyle = '#5ba189';
    ctx.fillRect(px + 6, py + 5, w - 12, h * 0.42);
    ctx.fillStyle = '#4f8f79';
    ctx.fillRect(px + 7, py + h * 0.48, w - 14, h * 0.34);
    ctx.restore();
    return;
  }

  if (def.id === 'workbench_indoor') {
    // Charming writing/craft desk with slate-blue runner, open sketchbook & brass desk lamp!
    ctx.fillStyle = '#291a14';
    ctx.fillRect(px + 1, py + 2, w - 2, h - 3);
    ctx.fillStyle = '#734a34';
    ctx.fillRect(px + 3, py + 4, w - 6, h - 7);
    // Slate-blue woven desk runner
    ctx.fillStyle = '#4e6385';
    ctx.fillRect(px + 4, py + 5, w - 8, h - 10);
    ctx.fillStyle = '#758cb0';
    ctx.fillRect(px + 4, py + 5, w - 8, 2);
    // Open sketchbook
    ctx.fillStyle = '#5e3c28';
    ctx.fillRect(px + w * 0.48, py + 7, 13, 8);
    ctx.fillStyle = '#f7f1e1';
    ctx.fillRect(px + w * 0.48 + 1, py + 8, 5, 6);
    ctx.fillRect(px + w * 0.48 + 7, py + 8, 5, 6);
    // Cozy blue desk lamp
    ctx.fillStyle = '#2d3f59';
    ctx.fillRect(px + 7, py + 2, 9, 8);
    ctx.fillStyle = '#5b82b0';
    ctx.fillRect(px + 8, py + 3, 7, 6);
    ctx.restore();
    return;
  }

  if (def.id === 'floor_lamp') {
    // Turned mahogany lampstand with warm cream pleated shade
    ctx.fillStyle = '#261611';
    ctx.fillRect(px + w * 0.42 - 1, py + 2, 5, h - 3);
    ctx.fillRect(px + w * 0.26 - 1, py + h - 6, w * 0.48 + 2, 5);
    ctx.fillStyle = '#6e4532';
    ctx.fillRect(px + w * 0.42, py + 2, 3, h - 4);
    ctx.fillRect(px + w * 0.26, py + h - 5, w * 0.48, 3);
    // Lampshade outline & warm cream glow
    ctx.fillStyle = '#5c4223';
    ctx.fillRect(px + w * 0.18 - 1, py - 9, w * 0.64 + 2, 13);
    ctx.fillStyle = '#fff3be';
    ctx.fillRect(px + w * 0.18, py - 8, w * 0.64, 11);
    ctx.fillStyle = '#e0bd6c';
    ctx.fillRect(px + w * 0.18, py - 8, w * 0.64, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + w * 0.34, py - 5, w * 0.32, 4);
    ctx.restore();
    return;
  }

  if (def.id === 'plant_stand') {
    // Multi-tier wooden ladder stand holding leafy potted herbs (Ref 2!)
    ctx.fillStyle = '#2d1c14';
    ctx.fillRect(px + 2, py + 2, w - 4, h - 3);
    ctx.fillStyle = '#734a31';
    ctx.fillRect(px + 4, py + 4, w - 8, h - 7);
    ctx.fillStyle = '#4f3120';
    ctx.fillRect(px + 4, py + h * 0.48, w - 8, 2);
    // Top pot
    ctx.fillStyle = '#b86246';
    ctx.fillRect(px + 5, py - 1, 7, 6);
    ctx.fillStyle = '#579c5c';
    ctx.fillRect(px + 3, py - 7, 11, 7);
    ctx.fillStyle = '#87c97e';
    ctx.fillRect(px + 5, py - 6, 4, 3);
    // Lower pot
    ctx.fillStyle = '#c47249';
    ctx.fillRect(px + w - 13, py + 11, 7, 6);
    ctx.fillStyle = '#4e9159';
    ctx.fillRect(px + w - 15, py + 5, 11, 7);
    ctx.restore();
    return;
  }

  if (def.id === 'sprinkler') {
    // Shining brass garden sprinkler with cross nozzle & sparkling mist pulse
    ctx.fillStyle = '#332613';
    ctx.fillRect(px + w * 0.25, py + h * 0.62, w * 0.5, h * 0.26);
    ctx.fillStyle = '#8a6d33';
    ctx.fillRect(px + w * 0.3, py + h * 0.64, w * 0.4, h * 0.2);
    ctx.fillStyle = '#332613';
    ctx.fillRect(px + w * 0.4, py + h * 0.25, w * 0.2, h * 0.44);
    ctx.fillStyle = '#d9b555';
    ctx.fillRect(px + w * 0.43, py + h * 0.27, w * 0.14, h * 0.4);
    ctx.fillStyle = '#f5dd87';
    ctx.fillRect(px + w * 0.28, py + h * 0.26, w * 0.44, 4);
    // Animated subtle water sparkle mist
    const mistPhase = (timeSec * 3 + item.x) % 1;
    ctx.fillStyle = `rgba(140, 224, 245, ${0.7 - mistPhase * 0.5})`;
    ctx.fillRect(px + w * 0.2 - mistPhase * 5, py + h * 0.2 + mistPhase * 6, 2, 2);
    ctx.fillRect(px + w * 0.8 + mistPhase * 5, py + h * 0.2 + mistPhase * 6, 2, 2);
    ctx.restore();
    return;
  }

  if (def.id === 'preserves_jar') {
    // Oak-rimmed fermenting preserves barrel jar with berry wax lid!
    ctx.fillStyle = '#291a12';
    ctx.fillRect(px + 4, py + 1, w - 8, h - 2);
    ctx.fillStyle = '#9c623d';
    ctx.fillRect(px + 6, py + 3, w - 12, h - 6);
    ctx.fillStyle = '#c28355';
    ctx.fillRect(px + 7, py + 3, 4, h - 8);
    // Iron barrel hoops
    ctx.fillStyle = '#3c424d';
    ctx.fillRect(px + 5, py + h * 0.36, w - 10, 2.5);
    ctx.fillRect(px + 5, py + h * 0.72, w - 10, 2.5);
    // Wax-sealed berry lid
    ctx.fillStyle = '#e05875';
    ctx.fillRect(px + 6, py - 1, w - 12, 5);
    ctx.fillStyle = '#ffb3c4';
    ctx.fillRect(px + 8, py, w - 16, 2);
    ctx.restore();
    return;
  }

  if (def.id === 'beehive') {
    // Cozy stacked wooden skep beehive with dark timber roof & orbiting golden honeybee!
    ctx.fillStyle = '#2b1e10';
    ctx.fillRect(px + 3, py + 2, w - 6, h - 3);
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(px + 5, py + 6, w - 10, h - 9);
    ctx.fillStyle = '#f2cb66';
    ctx.fillRect(px + 6, py + 7, w - 12, 4);
    ctx.fillStyle = '#b07b28';
    ctx.fillRect(px + 5, py + h * 0.45, w - 10, 2);
    ctx.fillRect(px + 5, py + h * 0.68, w - 10, 2);
    // Dark hive door slit
    ctx.fillStyle = '#24170a';
    ctx.fillRect(px + w * 0.38, py + h * 0.56, w * 0.24, 3);
    // Pitched shingle roof cap
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(px + 1, py + 1, w - 2, 6);
    ctx.fillStyle = '#875938';
    ctx.fillRect(px + 3, py + 1, w - 6, 2);
    // Tiny buzzing orbiting honeybee!
    const bx = px + w * 0.5 + Math.cos(timeSec * 3.8 + item.x) * (w * 0.58);
    const by = py + h * 0.22 + Math.sin(timeSec * 7.6 + item.y) * 4;
    ctx.fillStyle = '#f5d25d';
    ctx.fillRect(bx - 1.5, by - 1, 3, 2);
    ctx.fillStyle = '#291e12';
    ctx.fillRect(bx, by - 1, 1, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - 1, by - 2.5, 2, 1.5);
    ctx.restore();
    return;
  }

  if (def.id === 'tea_infuser') {
    // Hammered copper aromatic tea infuser with jade herb spout!
    ctx.fillStyle = '#2b1b13';
    ctx.fillRect(px + 5, py + 2, w - 10, h - 3);
    ctx.fillStyle = '#b8764b';
    ctx.fillRect(px + 7, py + 5, w - 14, h - 8);
    ctx.fillStyle = '#e09e70';
    ctx.fillRect(px + 8, py + 6, 4, h - 11);
    ctx.fillStyle = '#6fb586';
    ctx.fillRect(px + 8, py, w - 16, 4);
    // Tiny rising steam wisp
    const sOff = (timeSec * 14 + item.x * 3) % 10;
    ctx.fillStyle = `rgba(240, 250, 245, ${0.7 - sOff * 0.06})`;
    ctx.fillRect(px + w * 0.5 - 1, py - 3 - sOff, 2, 2);
    ctx.restore();
    return;
  }

  // Fallback styled wooden furniture
  ctx.fillStyle = '#261611';
  ctx.fillRect(px + 1, py + 1, w - 2, h - 2);
  ctx.fillStyle = def.primaryColor;
  ctx.fillRect(px + 3, py + 3, w - 6, h - 6);
  ctx.fillStyle = def.accentColor;
  ctx.fillRect(px + 5, py + 5, w - 10, Math.max(5, h * 0.34));
  ctx.restore();
}

/**
 * Draw expressive, richly animated pixel-art traveler sprite with:
 * - Outlined cozy storybook silhouette
 * - Smooth breathing, walk/run bob, arm/leg swing, squash & stretch
 * - Blinking eyes & rosy cheeks
 * - Trailing hair / scarf / cloak sway physics opposite movement direction
 * - ALL hairstyles, hats, glasses, backpacks, outfits & accessories
 * - Animated held tool actions (water pour, trowel, fishing rod, net swoop, camera flash, pet, celebrate)
 * - Subtle winter cold-breath cloud!
 */
export function drawDetailedCharacter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  appearance: PlayerAppearance,
  facing: Direction,
  action: PlayerAction,
  animDist: number,
  squash: { x: number; y: number },
  timeSec: number,
  snowCover: number
) {
  const isMoving = action === 'walk' || action === 'run';
  const speedFreq = action === 'run' ? 4.4 : 3.4;
  const breath = action === 'idle' ? Math.sin(timeSec * 3.0) * 0.9 : 0;
  const walkBob = isMoving ? Math.abs(Math.sin(animDist * speedFreq)) * (action === 'run' ? 3.2 : 2.1) : 0;
  const jumpOff = action === 'celebrate' ? Math.abs(Math.sin(timeSec * 12)) * 6 : 0;
  const sitOff = action === 'sit' ? 3.5 : 0;
  const legSwing = isMoving ? Math.sin(animDist * speedFreq) * (action === 'run' ? 3.4 : 2.2) : 0;
  const armSwing = isMoving ? -legSwing * 0.9 : 0;
  const hairSway = isMoving ? Math.sin(animDist * speedFreq - 0.8) * 1.8 : Math.sin(timeSec * 2.0) * 0.6;
  const tilt = isMoving && (facing === 'left' || facing === 'right') ? (facing === 'left' ? -0.06 : 0.06) : 0;
  const blink = (timeSec * 0.85) % 4.5 > 4.35;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(20, 28, 22, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.35, s * 0.28, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy - walkBob - jumpOff + breath + sitOff);
  ctx.rotate(tilt);
  ctx.scale(squash.x, squash.y);

  // Backpack drawn behind body when facing down/side
  if (appearance.backpack !== 'none' && facing !== 'up') {
    const bpColor =
      appearance.backpack === 'wicker'
        ? '#b5844c'
        : appearance.backpack === 'leaf_pack'
        ? '#588a5b'
        : '#a38b6b';
    ctx.fillStyle = '#38251a';
    ctx.fillRect(-s * 0.28, -s * 0.11, s * 0.56, s * 0.34);
    ctx.fillStyle = bpColor;
    ctx.fillRect(-s * 0.25, -s * 0.08, s * 0.5, s * 0.28);
  }

  // Shoes / legs with animated stepping
  const shoeC = appearance.shoes === 'slippers' ? '#d98a7c' : appearance.shoes === 'sneakers' ? '#ebe4d3' : '#4a3228';
  ctx.fillStyle = shoeC;
  ctx.fillRect(-s * 0.15, s * 0.17 + legSwing * 0.55, s * 0.12, s * 0.15);
  ctx.fillRect(s * 0.03, s * 0.17 - legSwing * 0.55, s * 0.12, s * 0.15);

  // Arms swinging behind/beside torso
  ctx.fillStyle = appearance.skinTone;
  const raiseArms = action === 'celebrate' ? -s * 0.22 : 0;
  ctx.fillRect(-s * 0.27, -s * 0.05 + armSwing * 0.45 + raiseArms, s * 0.08, s * 0.18);
  ctx.fillRect(s * 0.19, -s * 0.05 - armSwing * 0.45 + raiseArms, s * 0.08, s * 0.18);

  // Torso outline + outfit silhouette
  ctx.fillStyle = '#2e1f18';
  ctx.fillRect(-s * 0.22, -s * 0.14, s * 0.44, s * 0.37);
  ctx.fillStyle = appearance.outfitColor;
  ctx.fillRect(-s * 0.19, -s * 0.11, s * 0.38, s * 0.31);

  if (appearance.outfit === 'meadow_dress') {
    ctx.fillStyle = appearance.outfitColor;
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, s * 0.04);
    ctx.lineTo(-s * 0.25, s * 0.22);
    ctx.lineTo(s * 0.25, s * 0.22);
    ctx.lineTo(s * 0.18, s * 0.04);
    ctx.closePath();
    ctx.fill();
  } else if (appearance.outfit === 'baker_apron' || appearance.outfit === 'overalls') {
    ctx.fillStyle = appearance.outfit === 'baker_apron' ? '#f5eedc' : '#4a6b8c';
    ctx.fillRect(-s * 0.12, -s * 0.02, s * 0.24, s * 0.22);
  } else if (appearance.outfit === 'forest_cloak') {
    // Cozy triangular cloak cape hem & cream collar!
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(-s * 0.12, -s * 0.11, s * 0.24, s * 0.07);
    ctx.fillStyle = '#274231';
    ctx.fillRect(-s * 0.19, s * 0.14, s * 0.38, s * 0.06);
  }

  // Scarf accessory trailing gently with motion
  if (appearance.accessory === 'scarf') {
    ctx.fillStyle = '#e0644c';
    ctx.fillRect(-s * 0.2, -s * 0.14, s * 0.4, s * 0.09);
    ctx.fillRect(s * 0.08 + hairSway * 0.4, -s * 0.06, s * 0.08, s * 0.18);
  } else if (appearance.accessory === 'satchel') {
    ctx.strokeStyle = '#9c6e44';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.16, -s * 0.1);
    ctx.lineTo(s * 0.16, s * 0.15);
    ctx.stroke();
  } else if (appearance.accessory === 'bell_ribbon') {
    ctx.fillStyle = '#f28da4';
    ctx.fillRect(-s * 0.08, -s * 0.1, s * 0.16, s * 0.07);
    ctx.fillStyle = '#f7d25c';
    ctx.fillRect(-s * 0.03, -s * 0.08, 3, 3);
  }

  // Backpack drawn on top when facing UP (back view)
  if (appearance.backpack !== 'none' && facing === 'up') {
    const bpColor =
      appearance.backpack === 'wicker'
        ? '#b5844c'
        : appearance.backpack === 'leaf_pack'
        ? '#588a5b'
        : '#a38b6b';
    ctx.fillStyle = '#38251a';
    ctx.fillRect(-s * 0.2, -s * 0.1, s * 0.4, s * 0.28);
    ctx.fillStyle = bpColor;
    ctx.fillRect(-s * 0.17, -s * 0.07, s * 0.34, s * 0.22);
    ctx.fillStyle = '#e0c080';
    ctx.fillRect(-s * 0.06, s * 0.01, s * 0.12, 3);
  }

  // Head outline + warm skin tone
  ctx.fillStyle = '#38231a';
  ctx.beginPath();
  ctx.arc(0, -s * 0.28, s * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = appearance.skinTone;
  ctx.beginPath();
  ctx.arc(0, -s * 0.28, s * 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Hair base + swaying side locks
  ctx.fillStyle = appearance.hairColor;
  ctx.beginPath();
  ctx.arc(0, -s * 0.32, s * 0.24, Math.PI * 0.85, Math.PI * 2.15);
  ctx.fill();
  if (facing === 'up') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.27, s * 0.23, 0, Math.PI * 2);
    ctx.fill();
  }
  if (appearance.hairStyle === 'long' || appearance.hairStyle === 'braids' || appearance.hairStyle === 'curly') {
    ctx.fillRect(-s * 0.24 + hairSway * 0.35, -s * 0.28, s * 0.11, s * 0.27);
    ctx.fillRect(s * 0.13 + hairSway * 0.35, -s * 0.28, s * 0.11, s * 0.27);
  } else if (appearance.hairStyle === 'bob') {
    ctx.fillRect(-s * 0.23, -s * 0.3, s * 0.1, s * 0.16);
    ctx.fillRect(s * 0.13, -s * 0.3, s * 0.1, s * 0.16);
  } else if (appearance.hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.52, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive face (blinking eyes + rosy cheeks!)
  if (facing !== 'up') {
    const eyeOffX = facing === 'left' ? -2.5 : facing === 'right' ? 2.5 : 0;
    // Rosy cheeks
    ctx.fillStyle = 'rgba(235, 128, 136, 0.5)';
    ctx.fillRect(-s * 0.15 + eyeOffX, -s * 0.21, 3, 2);
    ctx.fillRect(s * 0.08 + eyeOffX, -s * 0.21, 3, 2);
    // Eyes
    ctx.fillStyle = '#291c17';
    if (blink || action === 'sleep' || action === 'celebrate') {
      ctx.fillRect(-s * 0.11 + eyeOffX, -s * 0.26, 3, 1.5);
      ctx.fillRect(s * 0.05 + eyeOffX, -s * 0.26, 3, 1.5);
    } else {
      ctx.fillRect(-s * 0.11 + eyeOffX, -s * 0.28, 2.5, 3);
      ctx.fillRect(s * 0.05 + eyeOffX, -s * 0.28, 2.5, 3);
      // Tiny eye sparkle!
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-s * 0.11 + eyeOffX, -s * 0.28, 1, 1);
      ctx.fillRect(s * 0.05 + eyeOffX, -s * 0.28, 1, 1);
    }
    // Glasses
    if (appearance.glasses !== 'none') {
      ctx.strokeStyle = appearance.glasses === 'sun_amber' ? '#d98c36' : '#523b28';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-s * 0.14 + eyeOffX, -s * 0.31, s * 0.12, s * 0.1);
      ctx.strokeRect(s * 0.02 + eyeOffX, -s * 0.31, s * 0.12, s * 0.1);
    }
  }

  // ---- Iconic Hats ----
  if (appearance.hat === 'witch_moss') {
    ctx.fillStyle = '#1f2e28';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.43, s * 0.4, s * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d473b';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.44, s * 0.37, s * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.44);
    ctx.quadraticCurveTo(s * 0.04, -s * 0.72, -s * 0.06, -s * 0.8);
    ctx.lineTo(s * 0.2, -s * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c49d56';
    ctx.fillRect(-s * 0.15, -s * 0.48, s * 0.3, 2.5);
  } else if (appearance.hat === 'straw_sun') {
    ctx.fillStyle = '#997a38';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.43, s * 0.38, s * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ebd07c';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.44, s * 0.35, s * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-s * 0.16, -s * 0.56, s * 0.32, s * 0.13);
    ctx.fillStyle = '#c95e4c';
    ctx.fillRect(-s * 0.16, -s * 0.48, s * 0.32, 2.5);
  } else if (appearance.hat === 'mushroom_cap') {
    ctx.fillStyle = '#852e2b';
    ctx.beginPath();
    ctx.arc(0, -s * 0.44, s * 0.3, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#d95750';
    ctx.beginPath();
    ctx.arc(0, -s * 0.45, s * 0.27, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#faf4e6';
    ctx.fillRect(-s * 0.12, -s * 0.62, 3, 3);
    ctx.fillRect(s * 0.06, -s * 0.56, 3, 3);
  } else if (appearance.hat === 'knit_beanie') {
    ctx.fillStyle = '#d98a4c';
    ctx.beginPath();
    ctx.arc(0, -s * 0.43, s * 0.25, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#b56a32';
    ctx.fillRect(-s * 0.24, -s * 0.46, s * 0.48, 4);
  } else if (appearance.hat === 'flower_crown') {
    ctx.fillStyle = '#f28da8';
    ctx.fillRect(-s * 0.18, -s * 0.46, 4, 4);
    ctx.fillStyle = '#f5d25d';
    ctx.fillRect(-2, -s * 0.48, 4, 4);
    ctx.fillStyle = '#98d98e';
    ctx.fillRect(s * 0.1, -s * 0.46, 4, 4);
  }

  // ---- Active Held Tool Animations! ----
  const dirSign = facing === 'left' ? -1 : 1;
  if (action === 'water') {
    // Copper watering can tipping with little pouring droplets
    ctx.fillStyle = '#c97b4b';
    ctx.fillRect(dirSign * s * 0.24, -s * 0.08, dirSign * s * 0.22, s * 0.16);
    ctx.fillStyle = '#87d4eb';
    ctx.fillRect(dirSign * s * 0.48, s * 0.02, 2.5, 4);
    ctx.fillRect(dirSign * s * 0.54, s * 0.12, 2.5, 4);
  } else if (action === 'plant') {
    ctx.fillStyle = '#a8a29a';
    ctx.fillRect(dirSign * s * 0.24, s * 0.02, dirSign * s * 0.18, 4);
  } else if (action === 'fish') {
    ctx.strokeStyle = '#8c623d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dirSign * s * 0.16, 0);
    ctx.lineTo(dirSign * s * 0.62, -s * 0.42);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(dirSign * s * 0.62, -s * 0.42);
    ctx.lineTo(dirSign * s * 0.68, s * 0.35 + Math.sin(timeSec * 4) * 3);
    ctx.stroke();
  } else if (action === 'net') {
    ctx.strokeStyle = '#8c623d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dirSign * s * 0.15, 0);
    ctx.lineTo(dirSign * s * 0.55, -s * 0.22);
    ctx.stroke();
    ctx.strokeStyle = '#eef7e6';
    ctx.beginPath();
    ctx.arc(dirSign * s * 0.64, -s * 0.26, 6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (action === 'camera') {
    ctx.fillStyle = '#3b322e';
    ctx.fillRect(-5, -s * 0.22, 10, 7);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(-2, -s * 0.2, 4, 3);
  }

  // Subtle cozy winter cold-breath puff!
  if (snowCover > 0.5 && facing !== 'up') {
    const bp = (timeSec * 0.7) % 1;
    if (bp < 0.65) {
      ctx.globalAlpha = (1 - bp / 0.65) * 0.55;
      ctx.fillStyle = '#f2fafc';
      ctx.beginPath();
      ctx.arc(dirSign * (s * 0.16 + bp * 7), -s * 0.18 - bp * 3, 2 + bp * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
}

/**
 * Draw charming outlined pixel-art wildlife sprites with vivid personality & motion
 */
export function drawDetailedWildlife(
  ctx: CanvasRenderingContext2D,
  w: WildlifeEntity,
  px: number,
  py: number,
  s: number,
  timeSec: number
) {
  const sp = SPECIES[w.speciesId];
  if (!sp) return;
  const dir = w.facing === 'left' ? -1 : 1;
  const hop =
    sp.behavior === 'hop' || sp.behavior === 'leap'
      ? Math.abs(Math.sin(w.animPhase * 4)) * 4.5
      : sp.behavior === 'flutter' || sp.behavior === 'drift'
      ? Math.sin(timeSec * 4.5 + w.animPhase) * 4 - 8
      : 0;

  if (sp.behavior === 'swim') {
    ctx.strokeStyle = 'rgba(225, 248, 255, 0.52)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(px, py + 3, s * 0.26, s * 0.11, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(20, 28, 22, 0.22)';
    ctx.beginPath();
    ctx.ellipse(px, py + 4, s * 0.2, s * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const dy = py - hop;
  if (sp.behavior === 'flutter' || sp.behavior === 'drift') {
    const wing = Math.abs(Math.sin(timeSec * 14 + w.animPhase)) * 4.5 + 2.5;
    ctx.fillStyle = sp.primaryColor;
    ctx.fillRect(px - wing - 1, dy - 2.5, wing, 5);
    ctx.fillRect(px + 1, dy - 2.5, wing, 5);
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(px - 1, dy - 3.5, 2, 7);
    return;
  }

  ctx.save();
  ctx.translate(px, dy);
  ctx.scale(dir, 1);

  if (sp.id === 'cloudtail_fox') {
    // Outlined curved fluffy tail + snout + pointed ears
    ctx.fillStyle = '#38251a';
    ctx.fillRect(-7, -5, 14, 9);
    ctx.fillStyle = sp.primaryColor;
    ctx.fillRect(-6, -4, 12, 7);
    ctx.fillRect(3, -9, 6, 6); // Head
    ctx.fillRect(3, -12, 2, 3); // Ear
    ctx.fillRect(7, -11, 2, 3); // Ear
    // Fluffy white-tipped tail wagging gently!
    const wag = Math.sin(timeSec * 5 + w.animPhase) * 2;
    ctx.fillStyle = sp.primaryColor;
    ctx.fillRect(-10, -5 + wag * 0.4, 5, 5);
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(-11, -5 + wag * 0.6, 3, 4);
    ctx.fillStyle = '#241812';
    ctx.fillRect(7, -7, 1.5, 1.5);
  } else if (sp.id === 'moonlight_deer') {
    // Magical pale silver stag with crisp slate outline, delicate antlers, slender legs & soft moon aura
    ctx.fillStyle = 'rgba(182, 224, 245, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, -4, 10, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Slender legs
    ctx.fillStyle = '#4c5f70';
    ctx.fillRect(-5, 2, 2, 4);
    ctx.fillRect(3, 2, 2, 4);
    // Outlined body
    ctx.fillStyle = '#3a4b59';
    ctx.fillRect(-7, -5, 13, 8);
    ctx.fillStyle = '#b4c9d6';
    ctx.fillRect(-6, -4, 11, 6);
    ctx.fillStyle = '#e8f4fa';
    ctx.fillRect(-5, -4, 8, 3);
    // Outlined neck & head
    ctx.fillStyle = '#3a4b59';
    ctx.fillRect(2, -11, 6, 8);
    ctx.fillRect(4, -10, 5, 4);
    ctx.fillStyle = '#dceaf2';
    ctx.fillRect(3, -10, 4, 6);
    ctx.fillRect(5, -9, 3, 3);
    // Glowing golden-ivory antlers
    ctx.fillStyle = '#5c4b36';
    ctx.fillRect(2, -15, 1.5, 4);
    ctx.fillRect(1, -14, 2, 1.5);
    ctx.fillRect(5, -15, 1.5, 4);
    ctx.fillRect(6, -14, 2, 1.5);
    // Fluffy tail & eye
    ctx.fillStyle = '#f2f9fc';
    ctx.fillRect(-8, -4, 2.5, 3);
    ctx.fillStyle = '#1f2b36';
    ctx.fillRect(6, -8.5, 1.5, 1.5);
  } else if (sp.id === 'moss_rabbit') {
    ctx.fillStyle = '#382a24';
    ctx.fillRect(-5, -5, 10, 9);
    ctx.fillStyle = sp.primaryColor;
    ctx.fillRect(-4, -4, 8, 7);
    ctx.fillRect(-3, -10, 2.5, 6);
    ctx.fillRect(1, -10, 2.5, 6);
    ctx.fillStyle = '#f2b8c6';
    ctx.fillRect(-2, -9, 1, 3);
    ctx.fillRect(2, -9, 1, 3);
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(-5, -1, 3, 3);
    ctx.fillStyle = '#241812';
    ctx.fillRect(2, -2, 1.5, 1.5);
  } else if (sp.id === 'acorn_squirrel') {
    ctx.fillStyle = '#38251a';
    ctx.fillRect(-5, -4, 9, 8);
    ctx.fillStyle = sp.primaryColor;
    ctx.fillRect(-4, -3, 7, 6);
    ctx.fillRect(-8, -9, 5, 8); // Big curly tail
    ctx.fillRect(1, -7, 2.5, 3);
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(-3, -1, 3, 3);
    ctx.fillStyle = '#241812';
    ctx.fillRect(2, -2, 1.5, 1.5);
  } else if (sp.id === 'woodland_bird') {
    ctx.fillStyle = '#2c3d4a';
    ctx.fillRect(-5, -5, 9, 8);
    ctx.fillStyle = sp.primaryColor;
    ctx.fillRect(-4, -4, 7, 6);
    ctx.fillStyle = sp.accentColor;
    ctx.fillRect(-2, -2, 4, 3);
    ctx.fillStyle = '#f2c144';
    ctx.fillRect(3, -3, 3.5, 2.5);
  } else if (sp.id === 'seed_wisps') {
    // Floating luminous cream spirit wisp
    const floatY = Math.sin(timeSec * 3.5 + w.animPhase) * 2.5;
    ctx.fillStyle = 'rgba(255, 240, 180, 0.34)';
    ctx.beginPath();
    ctx.arc(0, -4 + floatY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.arc(0, -4 + floatY, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Cute rounded silhouette for hedgehogs, frogs, ducks, and forest spirits
    ctx.fillStyle = '#38251a';
    ctx.beginPath();
    ctx.ellipse(0, -1, 5.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sp.primaryColor;
    ctx.beginPath();
    ctx.ellipse(0, -1, 4.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sp.accentColor;
    ctx.beginPath();
    ctx.ellipse(1.5, -1.5, 2, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f1612';
    ctx.fillRect(2.5, -2.5, 1.2, 1.2);
    if (w.wearingLeafHat) {
      ctx.fillStyle = '#d97a38';
      ctx.fillRect(-3, -6, 6, 2.5);
    }
  }
  ctx.restore();
}

/**
 * Draw expressive villager NPC sprites
 */
export function drawDetailedNPC(
  ctx: CanvasRenderingContext2D,
  npcDef: NPCDef,
  px: number,
  py: number,
  s: number,
  timeSec: number,
  hasQuestAvailable: boolean
) {
  const bob = Math.sin(timeSec * 2.5 + px * 0.05) * 1.0;
  ctx.fillStyle = 'rgba(20, 28, 22, 0.28)';
  ctx.beginPath();
  ctx.ellipse(px, py + s * 0.32, s * 0.25, s * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(px, py + bob);

  // Body with outline
  ctx.fillStyle = '#2e1f18';
  ctx.fillRect(-s * 0.2, -s * 0.12, s * 0.4, s * 0.36);
  ctx.fillStyle = npcDef.accentColor;
  ctx.fillRect(-s * 0.17, -s * 0.09, s * 0.34, s * 0.3);

  // Head
  ctx.fillStyle = '#38231a';
  ctx.beginPath();
  ctx.arc(0, -s * 0.28, s * 0.23, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = npcDef.primaryColor;
  ctx.beginPath();
  ctx.arc(0, -s * 0.28, s * 0.2, 0, Math.PI * 2);
  ctx.fill();

  if (npcDef.id === 'mallow') {
    ctx.fillRect(-s * 0.13, -s * 0.64, s * 0.09, s * 0.24);
    ctx.fillRect(s * 0.04, -s * 0.64, s * 0.09, s * 0.24);
  } else if (npcDef.hatColor) {
    ctx.fillStyle = npcDef.hatColor;
    ctx.beginPath();
    ctx.arc(0, -s * 0.38, s * 0.22, Math.PI, 0);
    ctx.fill();
  }

  ctx.fillStyle = '#291d18';
  ctx.fillRect(-s * 0.08, -s * 0.28, 2, 2.5);
  ctx.fillRect(s * 0.04, -s * 0.28, 2, 2.5);

  if (hasQuestAvailable) {
    const qBob = Math.sin(timeSec * 4) * 1.6;
    ctx.fillStyle = '#5c4114';
    ctx.fillRect(-6, -s * 0.85 + qBob, 12, 12);
    ctx.fillStyle = '#f5d25d';
    ctx.fillRect(-5, -s * 0.84 + qBob, 10, 10);
    ctx.fillStyle = '#3b281c';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -s * 0.84 + 8 + qBob);
  }

  ctx.fillStyle = 'rgba(247, 241, 225, 0.9)';
  ctx.fillRect(-20, s * 0.36, 40, 11);
  ctx.fillStyle = '#3b2b22';
  ctx.font = '600 8px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(npcDef.name, 0, s * 0.36 + 8);
  ctx.restore();
}

/**
 * Draw cozy Wooden Shipping Bin beside the cottage clearing with brass clasp & coin badge!
 */
export function drawShippingBin(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  s: number,
  queuedCount: number,
  timeSec: number
) {
  const w = s * 1.15;
  const h = s * 0.95;
  const ox = px - (w - s) * 0.5;
  const oy = py + s * 0.08;

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 14, 10, 0.28)';
  ctx.fillRect(ox + 1, oy + h - 3, w - 2, 5);

  // Sturdy dark-outlined oak crate
  ctx.fillStyle = '#261611';
  ctx.fillRect(ox, oy, w, h);
  ctx.fillStyle = '#875835';
  ctx.fillRect(ox + 2, oy + 4, w - 4, h - 6);
  ctx.fillStyle = '#a36c42';
  ctx.fillRect(ox + 2, oy + 4, w - 4, 4);
  // Slatted wood lines
  ctx.fillStyle = '#5c3820';
  ctx.fillRect(ox + 2, oy + h * 0.5, w - 4, 1.5);
  ctx.fillRect(ox + 2, oy + h * 0.72, w - 4, 1.5);
  // Sloped overhanging hinged lid
  const lidLift = queuedCount > 0 ? Math.abs(Math.sin(timeSec * 3.2)) * 1.5 : 0;
  ctx.fillStyle = '#261611';
  ctx.fillRect(ox - 1, oy - 3 - lidLift, w + 2, 8);
  ctx.fillStyle = '#9c6841';
  ctx.fillRect(ox + 1, oy - 1 - lidLift, w - 2, 5);
  // Brass hinges & lock clasp
  ctx.fillStyle = '#e0b34c';
  ctx.fillRect(ox + w * 0.44, oy + 3 - lidLift, 4, 5);

  // Cute golden shipping badge when items are queued for tonight's pickup!
  if (queuedCount > 0) {
    const bob = Math.sin(timeSec * 4) * 2;
    ctx.fillStyle = '#332411';
    ctx.fillRect(ox + w * 0.5 - 8, oy - 16 + bob, 16, 11);
    ctx.fillStyle = '#f5d25d';
    ctx.fillRect(ox + w * 0.5 - 7, oy - 15 + bob, 14, 9);
    ctx.fillStyle = '#332411';
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${queuedCount}`, ox + w * 0.5, oy - 8 + bob);
  }
}

/**
 * Draw breathtaking Ancient Spirit Restoration Shrine Altar (replaces flat circles!)
 */
export function drawSpiritShrine(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  s: number,
  restored: boolean,
  timeSec: number
) {
  const cx = px + s * 0.5;
  const cy = py + s * 0.5;

  // Soft magical aura halo when restored
  if (restored) {
    const pulse = 1 + Math.sin(timeSec * 2.4) * 0.08;
    const rad = s * 1.9 * pulse;
    const grad = ctx.createRadialGradient(cx, cy - 2, 2, cx, cy - 2, rad);
    grad.addColorStop(0, 'rgba(130, 238, 178, 0.36)');
    grad.addColorStop(0.5, 'rgba(247, 218, 110, 0.16)');
    grad.addColorStop(1, 'rgba(130, 238, 178, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mossy octagonal stone altar base
  ctx.fillStyle = 'rgba(20, 16, 12, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.25, s * 0.85, s * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = restored ? '#3a4a3f' : '#3d3b37';
  ctx.fillRect(cx - s * 0.58, cy - s * 0.06, s * 1.16, s * 0.46);
  ctx.fillStyle = restored ? '#d9ccb2' : '#858077';
  ctx.fillRect(cx - s * 0.52, cy - s * 0.02, s * 1.04, s * 0.36);
  ctx.fillStyle = restored ? '#f2ead7' : '#a8a298';
  ctx.fillRect(cx - s * 0.48, cy - s * 0.02, s * 0.96, 4);

  // Carved stone rune pillar
  ctx.fillStyle = restored ? '#334237' : '#3d3b37';
  ctx.fillRect(cx - s * 0.28, cy - s * 0.62, s * 0.56, s * 0.66);
  ctx.fillStyle = restored ? '#e6dbc5' : '#969087';
  ctx.fillRect(cx - s * 0.22, cy - s * 0.58, s * 0.44, s * 0.58);

  if (restored) {
    // Floating glowing emerald-gold spirit crystal!
    const bob = Math.sin(timeSec * 3.2) * 3;
    ctx.fillStyle = '#316e51';
    ctx.fillRect(cx - 5, cy - s * 0.95 + bob, 10, 12);
    ctx.fillStyle = '#7bf0b2';
    ctx.fillRect(cx - 4, cy - s * 0.91 + bob, 8, 9);
    ctx.fillStyle = '#f2fff8';
    ctx.fillRect(cx - 2, cy - s * 0.86 + bob, 3, 4);
    // Tiny blooming flowers around restored base
    ctx.fillStyle = '#f7d86b';
    ctx.fillRect(cx - s * 0.62, cy + s * 0.28, 3, 3);
    ctx.fillStyle = '#f29eb3';
    ctx.fillRect(cx + s * 0.52, cy + s * 0.22, 3, 3);
  } else {
    // Quiet mossy sleeping stone glyph
    ctx.fillStyle = '#5c7559';
    ctx.fillRect(cx - s * 0.2, cy - s * 0.56, s * 0.32, 3);
    ctx.fillStyle = '#66625b';
    ctx.fillRect(cx - 2, cy - s * 0.36, 4, 8);
  }
}

/**
 * Draw crisp bobbing Artisan Machine icon bubble (Golden Ready vs Quiet Processing)
 */
export function drawArtisanBubble(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  s: number,
  ready: boolean,
  emoji: string,
  progressRatio: number,
  timeSec: number
) {
  const cx = px + s * 0.5;
  if (ready) {
    const bob = Math.sin(timeSec * 4.5) * 2.5;
    // Soft warm glow halo behind ready harvest bubble
    ctx.fillStyle = 'rgba(255, 224, 112, 0.35)';
    ctx.beginPath();
    ctx.arc(cx, py - 12 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b2511';
    ctx.fillRect(cx - 8, py - 20 + bob, 16, 15);
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(cx - 7, py - 19 + bob, 14, 13);
    // Tiny bubble tail
    ctx.fillStyle = '#3b2511';
    ctx.fillRect(cx - 2, py - 5 + bob, 4, 2);
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(cx - 1, py - 6 + bob, 2, 2);
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(emoji, cx, py - 9 + bob);
  } else {
    // Crisp outlined progress bar lifted cleanly above active machine rim
    ctx.fillStyle = '#2b1b11';
    ctx.fillRect(cx - 11, py - 11, 22, 6);
    ctx.fillStyle = '#523926';
    ctx.fillRect(cx - 10, py - 10, 20, 4);
    ctx.fillStyle = '#f5cb5c';
    ctx.fillRect(cx - 10, py - 10, Math.max(2, 20 * Math.min(1, progressRatio)), 4);
  }
}

/**
 * Draw magical Seasonal Festival Sky Effects & Starry Night Shooting Stars!
 */
export function drawFestivalSkyEffects(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  season: string,
  isFestival: boolean,
  isNight: boolean,
  isEvening: boolean,
  timeSec: number
) {
  // Subtle shooting star streak gliding across clear night skies!
  if (isNight && Math.sin(timeSec * 0.42) > 0.92) {
    const p = ((timeSec * 1.4) % 1);
    const sx = canvasWidth * 0.18 + p * canvasWidth * 0.5;
    const sy = canvasHeight * 0.08 + p * canvasHeight * 0.18;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 248, 205, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 28, sy - 10);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 1, sy - 1, 2.5, 2.5);
    ctx.restore();
  }

  if (!isFestival) return;

  if (season === 'Winter' && (isNight || isEvening)) {
    // Undulating emerald-cyan-violet Aurora Borealis ribbon across the winter sky!
    ctx.save();
    for (let band = 0; band < 2; band++) {
      const grad = ctx.createLinearGradient(0, 0, canvasWidth, 0);
      grad.addColorStop(0, 'rgba(92, 235, 195, 0)');
      grad.addColorStop(0.35, band === 0 ? 'rgba(92, 235, 195, 0.18)' : 'rgba(130, 178, 250, 0.14)');
      grad.addColorStop(0.65, band === 0 ? 'rgba(155, 128, 250, 0.16)' : 'rgba(92, 235, 195, 0.15)');
      grad.addColorStop(1, 'rgba(92, 235, 195, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      const baseY = 24 + band * 26;
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= canvasWidth; x += 24) {
        const wave = Math.sin(x * 0.012 + timeSec * 0.9 + band * 2) * 14;
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(canvasWidth, baseY + 52);
      ctx.lineTo(0, baseY + 52);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (season === 'Spring' || season === 'Autumn') {
    // Floating glowing paper sky lanterns rising gently!
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const lx = ((i * 97 + timeSec * 12) % (canvasWidth + 40)) - 20;
      const ly = canvasHeight - (((i * 63 + timeSec * 18) % (canvasHeight + 40)));
      const rad = 16;
      const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, rad);
      glow.addColorStop(0, season === 'Spring' ? 'rgba(255, 190, 210, 0.55)' : 'rgba(255, 200, 115, 0.55)');
      glow.addColorStop(1, 'rgba(255, 180, 120, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = season === 'Spring' ? '#ffc4d4' : '#ffcf73';
      ctx.fillRect(lx - 2.5, ly - 3.5, 5, 7);
    }
    ctx.restore();
  } else if (season === 'Summer' && (isNight || isEvening)) {
    // Joyful golden & coral summer festival firework blossoms!
    ctx.save();
    for (let b = 0; b < 3; b++) {
      const cycle = (timeSec * 0.45 + b * 0.33) % 1;
      const fx = canvasWidth * (0.24 + b * 0.26);
      const fy = canvasHeight * (0.22 + (b % 2) * 0.12);
      const alpha = Math.max(0, 1 - cycle);
      const radius = cycle * 42;
      ctx.fillStyle =
        b === 0
          ? `rgba(255, 224, 115, ${alpha})`
          : b === 1
          ? `rgba(255, 145, 175, ${alpha})`
          : `rgba(128, 232, 245, ${alpha})`;
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * Math.PI * 2;
        ctx.fillRect(fx + Math.cos(ang) * radius, fy + Math.sin(ang) * radius, 2.5, 2.5);
      }
    }
    ctx.restore();
  }
}

