import { getAllSpriteStackDefs } from './sprites';
import {
  CAMP_FIRE_X,
  CAMP_FIRE_Y,
  getLakeField,
  LAKE_CENTER_X,
  LAKE_CENTER_Y,
  LANTERN_X,
  LANTERN_Y,
  seededNoise,
  SWING_ANCHOR_X,
  SWING_ANCHOR_Y,
  TENT_X,
  TENT_Y,
  WORLD_H,
  WORLD_W,
} from './simulation';
import type { CharacterState, PropEntity, SimulationState, SpriteStackDef } from './types';

/**
 * 2x fine pixel-art canvas resolution (960 x 540) over the 480 x 270 logical world.
 * Gives 4x pixel density for razor-thin skate blade lines, fine kite pixels,
 * refined meadow/ice/camp ground texture, and crisp props even at 2x Follow zoom.
 */
const RENDER_SCALE = 2;
const CANVAS_W = WORLD_W * RENDER_SCALE;
const CANVAS_H = WORLD_H * RENDER_SCALE;

/** Snap a world coordinate to the crisp 960x540 fine pixel grid (0.5 world-unit steps). */
function snapFine(v: number): number {
  return Math.round(v * RENDER_SCALE) / RENDER_SCALE;
}

interface BakedSprite {
  def: SpriteStackDef;
  canvases: HTMLCanvasElement[];
}

interface PrebakedProp {
  canvas: HTMLCanvasElement;
  /** Anchor offset in logical world units */
  anchorX: number;
  anchorY: number;
  /** Logical world draw size */
  worldW: number;
  worldH: number;
}

/** Smooth 2D value noise for organic snowdrifts and frosted winter meadow transitions */
function hash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x: number, y: number): number {
  return (
    valueNoise2D(x, y) * 0.55 +
    valueNoise2D(x * 2.03 + 17.1, y * 2.03 + 9.4) * 0.3 +
    valueNoise2D(x * 4.11 + 31.7, y * 4.11 + 21.2) * 0.15
  );
}

/**
 * Plot a razor-sharp 1px Bresenham line directly in 960x540 integer canvas pixels
 * with zero Canvas2D stroke anti-aliasing blur.
 */
function plotCrispPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);

  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  ctx.fillStyle = color;
  for (let guard = 0; guard < 256; guard++) {
    ctx.fillRect(ix0, iy0, 1, 1);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

export class DioramaRenderer {
  private groundCanvas: HTMLCanvasElement;
  private entityCanvas: HTMLCanvasElement;
  private groundCtx: CanvasRenderingContext2D;
  private entityCtx: CanvasRenderingContext2D;

  private baseTerrainCanvas: HTMLCanvasElement;
  private trailCanvas: HTMLCanvasElement;
  private trailCtx: CanvasRenderingContext2D;

  private bakedSprites: Record<string, BakedSprite> = {};
  private prebakedProps: Record<string, PrebakedProp> = {};
  private warmGlowCanvas: HTMLCanvasElement;
  private sunsetOverlayCanvas: HTMLCanvasElement;
  private kiteSpriteCanvas: HTMLCanvasElement;
  private vignetteDayCanvas: HTMLCanvasElement;
  private vignetteSunsetCanvas: HTMLCanvasElement;
  private vignetteNightCanvas: HTMLCanvasElement;

  private trailFadeAccum = 0;
  private lastGroundCamX = NaN;
  private lastGroundCamY = NaN;
  private lastGroundZoom = NaN;
  private starSeeds: Array<{ x: number; y: number; phase: number; size: number }> = [];

  constructor(groundCanvas: HTMLCanvasElement, entityCanvas: HTMLCanvasElement) {
    this.groundCanvas = groundCanvas;
    this.entityCanvas = entityCanvas;

    this.groundCanvas.width = CANVAS_W;
    this.groundCanvas.height = CANVAS_H;
    this.entityCanvas.width = CANVAS_W;
    this.entityCanvas.height = CANVAS_H;

    const gCtx = groundCanvas.getContext('2d');
    const eCtx = entityCanvas.getContext('2d');
    if (!gCtx || !eCtx) {
      throw new Error('2D canvas context unavailable');
    }
    this.groundCtx = gCtx;
    this.entityCtx = eCtx;
    this.groundCtx.imageSmoothingEnabled = false;
    this.entityCtx.imageSmoothingEnabled = false;

    this.baseTerrainCanvas = document.createElement('canvas');
    this.baseTerrainCanvas.width = CANVAS_W;
    this.baseTerrainCanvas.height = CANVAS_H;

    this.trailCanvas = document.createElement('canvas');
    this.trailCanvas.width = CANVAS_W;
    this.trailCanvas.height = CANVAS_H;
    const tCtx = this.trailCanvas.getContext('2d');
    if (!tCtx) {
      throw new Error('Trail canvas context unavailable');
    }
    this.trailCtx = tCtx;
    this.trailCtx.imageSmoothingEnabled = false;

    this.warmGlowCanvas = this.createGlowCanvas();
    this.sunsetOverlayCanvas = this.createSunsetOverlayCanvas();
    this.kiteSpriteCanvas = this.createKiteSpriteCanvas();
    this.vignetteDayCanvas = this.createVignetteCanvas('rgba(220, 238, 255, 0.22)');
    this.vignetteSunsetCanvas = this.createVignetteCanvas('rgba(255, 224, 198, 0.16)');
    this.vignetteNightCanvas = this.createVignetteCanvas('rgba(128, 166, 222, 0.16)');

    this.bakeAllSprites();
    this.renderStaticTerrain();
    this.initLakeStars();
  }

  private createGlowCanvas(): HTMLCanvasElement {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
      grad.addColorStop(0, 'rgba(255, 214, 126, 0.92)');
      grad.addColorStop(0.35, 'rgba(255, 148, 62, 0.45)');
      grad.addColorStop(0.7, 'rgba(245, 108, 38, 0.14)');
      grad.addColorStop(1, 'rgba(245, 96, 32, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    return c;
  }

  private createSunsetOverlayCanvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = CANVAS_W;
    c.height = CANVAS_H;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, CANVAS_W * 0.4, CANVAS_H);
      grad.addColorStop(0, 'rgba(255, 166, 86, 0.24)');
      grad.addColorStop(0.55, 'rgba(236, 120, 92, 0.20)');
      grad.addColorStop(1, 'rgba(112, 62, 128, 0.28)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
    return c;
  }

  /**
   * Fine high-resolution 27x35 pixel-art diamond kite (drawn at 0.5 world scale = 13.5x17.5 world units).
   * Crisp 1-fine-pixel outline, soft 4-panel quilted fabric shading, slender bamboo spars & corner tassels.
   */
  private createKiteSpriteCanvas(): HTMLCanvasElement {
    const w = 27;
    const h = 35;
    const cx = 13;
    const cy = 12;
    const topY = 1;
    const botY = 33;
    const maxHalfW = 11;

    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return c;
    ctx.imageSmoothingEnabled = false;

    // Precompute exact symmetric half-width per row for clean 1px border & interior fill
    const halfWidths: number[] = new Array(h).fill(-1);
    for (let y = topY; y <= botY; y++) {
      if (y <= cy) {
        halfWidths[y] = Math.round(((y - topY) / (cy - topY)) * maxHalfW);
      } else {
        halfWidths[y] = Math.round(((botY - y) / (botY - cy)) * maxHalfW);
      }
    }

    const px = (x: number, y: number, color: string) => {
      if (x >= 0 && x < w && y >= 0 && y < h) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    };

    for (let y = topY; y <= botY; y++) {
      const hw = halfWidths[y];
      if (hw < 0) continue;

      const prevHw = y > topY ? halfWidths[y - 1] : -1;
      const nextHw = y < botY ? halfWidths[y + 1] : -1;

      for (let dx = -hw; dx <= hw; dx++) {
        const x = cx + dx;
        const adx = Math.abs(dx);
        const isOuterEdge =
          y === topY ||
          y === botY ||
          adx === hw ||
          (prevHw >= 0 && adx > prevHw) ||
          (nextHw >= 0 && adx > nextHw);

        if (isOuterEdge) {
          px(x, y, '#3d334a'); // delicate soft plum-charcoal 1px outline
          continue;
        }

        // Slender 1px bamboo cross-spars
        if (dx === 0) {
          const isNode = y === 6 || y === 19 || y === 26;
          px(x, y, isNode ? '#6c4424' : '#94633a');
          continue;
        }
        if (y === cy) {
          px(x, y, adx % 4 === 0 ? '#6c4424' : '#9c6a40');
          continue;
        }

        // Quilted 4-panel fabric shading with gentle directional sheen & subtle fine weave
        const weave = ((x + y) & 1) === 0;
        const innerDist = Math.max(0, hw - adx);

        if (dx < 0 && y < cy) {
          // Top-left: warm coral-rose panel
          if (innerDist >= 2 && y <= cy - 2 && weave && dx >= -hw + 2) {
            px(x, y, '#fa858e');
          } else if (innerDist <= 1 || y === cy - 1) {
            px(x, y, '#cf3e4d');
          } else {
            px(x, y, '#eb5362');
          }
        } else if (dx > 0 && y < cy) {
          // Top-right: sunlit marigold gold panel
          if (innerDist >= 2 && y <= cy - 2 && weave) {
            px(x, y, '#ffe07a');
          } else if (innerDist <= 1 || y === cy - 1) {
            px(x, y, '#d99b1e');
          } else {
            px(x, y, '#f4bc36');
          }
        } else if (dx < 0 && y > cy) {
          // Bottom-left: crisp sky cerulean panel
          if (innerDist >= 2 && y >= cy + 2 && y <= 24 && weave) {
            px(x, y, '#7cc4ee');
          } else if (innerDist <= 1 || y === cy + 1) {
            px(x, y, '#3278a8');
          } else {
            px(x, y, '#4798cc');
          }
        } else {
          // Bottom-right: cozy warm cream linen panel
          if (innerDist >= 2 && y >= cy + 2 && y <= 24 && weave) {
            px(x, y, '#ffffff');
          } else if (innerDist <= 1 || y === cy + 1) {
            px(x, y, '#ddd0b6');
          } else {
            px(x, y, '#f4ebd7');
          }
        }
      }
    }

    // Fine lashed cream spar knot at center intersection
    px(cx, cy, '#fff8eb');
    px(cx - 1, cy - 1, '#e8dbc1');
    px(cx + 1, cy + 1, '#e8dbc1');
    px(cx + 1, cy - 1, '#e8dbc1');
    px(cx - 1, cy + 1, '#e8dbc1');

    // Tiny delicate wing-tip tassels
    px(cx - maxHalfW - 1, cy + 1, '#eb5362');
    px(cx - maxHalfW - 1, cy + 2, '#fa858e');
    px(cx + maxHalfW + 1, cy + 1, '#f4bc36');
    px(cx + maxHalfW + 1, cy + 2, '#ffe07a');

    return c;
  }

  private createVignetteCanvas(edgeColor: string): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = CANVAS_W;
    c.height = CANVAS_H;
    const ctx = c.getContext('2d');
    if (ctx) {
      const vig = ctx.createRadialGradient(
        CANVAS_W / 2,
        CANVAS_H / 2,
        CANVAS_H * 0.4,
        CANVAS_W / 2,
        CANVAS_H / 2,
        CANVAS_W * 0.62
      );
      vig.addColorStop(0, 'rgba(255, 255, 255, 0)');
      vig.addColorStop(0.8, 'rgba(255, 255, 255, 0)');
      vig.addColorStop(1, edgeColor);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
    return c;
  }

  private bakeAllSprites(): void {
    const defs = getAllSpriteStackDefs();
    for (const key of Object.keys(defs)) {
      const def = defs[key];
      const canvases: HTMLCanvasElement[] = [];
      for (let s = 0; s < def.slices.length; s++) {
        const slice = def.slices[s];
        const c = document.createElement('canvas');
        c.width = def.width;
        c.height = def.height;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          for (let y = 0; y < def.height; y++) {
            const row = slice[y];
            for (let x = 0; x < def.width; x++) {
              const ch = row[x];
              if (ch !== '.' && def.palette[ch]) {
                ctx.fillStyle = def.palette[ch];
                ctx.fillRect(x, y, 1, 1);
              }
            }
          }
        }
        canvases.push(c);
      }
      this.bakedSprites[key] = { def, canvases };
    }
  }

  /**
   * Pre-bake static volumetric props at 2x fine resolution so rotated slices,
   * vertical slice stepping, and ground shadows are crisp and stair-step free even at 2x zoom.
   */
  private getOrBakeStaticProp(
    cacheKey: string,
    prop: PropEntity,
    minSlice = 0,
    maxSlice?: number,
    includeShadow = true
  ): PrebakedProp | null {
    if (this.prebakedProps[cacheKey]) {
      return this.prebakedProps[cacheKey];
    }
    const baked = this.bakedSprites[prop.spriteKey];
    if (!baked) return null;

    const { def, canvases } = baked;
    const step = prop.sliceStep ?? def.sliceStep;
    const end = maxSlice !== undefined ? Math.min(canvases.length - 1, maxSlice) : canvases.length - 1;
    const diag = Math.ceil(Math.hypot(def.width, def.height));
    const worldH = Math.ceil(canvases.length * step) + diag + 12;
    const worldW = Math.max(diag + 8, Math.ceil(prop.shadowRx * 2 + 8));
    const anchorX = Math.floor(worldW / 2);
    const anchorY = worldH - Math.ceil(diag / 2) - 4;

    const c = document.createElement('canvas');
    c.width = worldW * RENDER_SCALE;
    c.height = worldH * RENDER_SCALE;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    ctx.scale(RENDER_SCALE, RENDER_SCALE);

    if (includeShadow) {
      this.drawShadow(ctx, anchorX, anchorY, prop.shadowRx, prop.shadowRy, 0.24);
    }

    const halfW = def.width / 2;
    const halfH = def.height / 2;
    for (let i = minSlice; i <= end; i++) {
      ctx.save();
      ctx.translate(anchorX, snapFine(anchorY - i * step));
      ctx.scale(1, 0.84);
      ctx.rotate(prop.angle);
      ctx.drawImage(canvases[i], -halfW, -halfH);
      ctx.restore();
    }

    const entry: PrebakedProp = { canvas: c, anchorX, anchorY, worldW, worldH };
    this.prebakedProps[cacheKey] = entry;
    return entry;
  }

  private initLakeStars(): void {
    for (let i = 0; i < 38; i++) {
      const x = 32 + seededNoise(i * 11.7) * 142;
      const y = 62 + seededNoise(i * 17.3) * 154;
      if (getLakeField(x, y) < 0.88) {
        this.starSeeds.push({
          x: snapFine(x),
          y: snapFine(y),
          phase: seededNoise(i * 5.9) * Math.PI * 2,
          size: seededNoise(i * 23.1) > 0.72 ? 1 : 0.5,
        });
      }
    }
  }

  private renderStaticTerrain(): void {
    const ctx = this.baseTerrainCanvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const img = ctx.createImageData(CANVAS_W, CANVAS_H);
    const data = img.data;

    const setPixel = (x: number, y: number, r: number, g: number, b: number) => {
      const idx = (y * CANVAS_W + x) * 4;
      data[idx] = Math.max(0, Math.min(255, r));
      data[idx + 1] = Math.max(0, Math.min(255, g));
      data[idx + 2] = Math.max(0, Math.min(255, b));
      data[idx + 3] = 255;
    };

    // High-resolution 960x540 fine pixel terrain generation
    for (let cy = 0; cy < CANVAS_H; cy++) {
      const y = cy / RENDER_SCALE;
      for (let cx = 0; cx < CANVAS_W; cx++) {
        const x = cx / RENDER_SCALE;
        const lakeD = getLakeField(x, y);
        const hash = seededNoise(cx * 0.37 + cy * 1.13);
        const dither = (((cx & 1) ^ (cy & 1)) - 0.5) * 0.036;
        const organic = fbm2D(x * 0.022, y * 0.024);

        if (lakeD < 0.94) {
          // Glossy frozen lake ice with smooth aqua depth and delicate diagonal sheen bands
          const sheen = Math.sin((x + y * 0.78) * 0.072);
          const centerDepth = 1 - lakeD;
          let r = 184 - centerDepth * 24;
          let g = 222 - centerDepth * 14;
          let b = 240 - centerDepth * 5;

          if (sheen > 0.68 && lakeD < 0.86) {
            r += 22;
            g += 16;
            b += 9;
          } else if (lakeD > 0.82) {
            // Soft frosted rim near snowy bank
            r += 24;
            g += 15;
            b += 7;
          }
          if (hash > 0.955) {
            r += 8;
            g += 8;
            b += 6;
          }
          setPixel(cx, cy, r, g, b);
        } else if (lakeD < 1.035) {
          // Smooth sculpted snowy bank lip using continuous angle shading
          const ang = Math.atan2(y - LAKE_CENTER_Y, x - LAKE_CENTER_X);
          const shade = -Math.sin(ang) * 11;
          setPixel(cx, cy, 212 + shade, 227 + shade, 240 + shade * 0.6);
        } else {
          // Organic transition: snowdrifts -> frosted sage winter meadow -> warm pine-needle camp pad
          const distClearing = Math.hypot((x - 270) / 86, (y - 168) / 56);
          const distSwing = Math.hypot((x - SWING_ANCHOR_X) / 50, (y - (SWING_ANCHOR_Y + 8)) / 34);
          const distCamp = Math.hypot((x - CAMP_FIRE_X) / 34, (y - CAMP_FIRE_Y) / 26);
          const meadowMask = Math.max(0, 1 - Math.min(distClearing, distSwing));

          if (distCamp < 0.72 + (organic - 0.5) * 0.22) {
            // Fine warm pine-needle & packed earth campfire clearing
            const inner = distCamp < 0.44 + (organic - 0.5) * 0.08;
            const r = inner ? 160 : 184;
            const g = inner ? 141 : 170;
            const b = inner ? 123 : 152;
            const grain = (hash - 0.5) * 11;
            setPixel(cx, cy, r + grain, g + grain, b + grain);
          } else {
            const grassScore = meadowMask * 0.92 + (organic - 0.48) * 0.85 + dither;
            if (grassScore > 0.52) {
              const gVar = hash > 0.78 ? 7 : hash < 0.18 ? -5 : 0;
              setPixel(cx, cy, 162 + gVar, 194 + gVar, 158 + gVar * 0.6);
            } else if (grassScore > 0.36) {
              const gVar = hash > 0.72 ? 6 : 0;
              setPixel(cx, cy, 192 + gVar, 216 + gVar, 194 + gVar * 0.6);
            } else if (grassScore > 0.25) {
              setPixel(cx, cy, 218, 232, 228);
            } else {
              const drift = fbm2D(x * 0.016 + 4.2, y * 0.022 + 2.8) + dither;
              if (drift > 0.62) {
                setPixel(cx, cy, 246, 250, 255);
              } else if (drift < 0.37) {
                setPixel(cx, cy, 218, 231, 244);
              } else {
                const sparkle = hash > 0.988 ? 9 : 0;
                setPixel(cx, cy, 234 + sparkle, 242 + sparkle, 250 + sparkle * 0.5);
              }
            }
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    // Delicate razor-thin 1px crystalline subsurface ice cracks on frozen lake (960x540 space)
    const cracks = [
      [
        [68, 108],
        [86, 118],
        [98, 114],
        [114, 126],
      ],
      [
        [128, 162],
        [112, 174],
        [94, 172],
        [82, 184],
      ],
      [
        [56, 152],
        [72, 158],
        [76, 168],
      ],
    ];
    for (const crack of cracks) {
      for (let i = 0; i < crack.length - 1; i++) {
        plotCrispPixelLine(
          ctx,
          crack[i][0] * RENDER_SCALE,
          crack[i][1] * RENDER_SCALE,
          crack[i + 1][0] * RENDER_SCALE,
          crack[i + 1][1] * RENDER_SCALE,
          'rgba(255, 255, 255, 0.34)'
        );
      }
    }

    // Fine-grained wooden lakeside pier planks stepping onto the ice
    for (let px = 171; px <= 187; px += 3) {
      const fx = px * RENDER_SCALE;
      const fy = 129 * RENDER_SCALE;
      ctx.fillStyle = px % 2 === 0 ? '#8c6343' : '#785235';
      ctx.fillRect(fx, fy, 4, 34);
      ctx.fillStyle = '#ab805c';
      ctx.fillRect(fx, fy, 1, 34);
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(fx + 4, fy, 1, 34);
      // Tiny iron plank nails
      ctx.fillStyle = '#4e3522';
      ctx.fillRect(fx + 1, fy + 3, 1, 1);
      ctx.fillRect(fx + 1, fy + 30, 1, 1);
    }
    ctx.fillStyle = '#eef6fd';
    ctx.fillRect(172 * RENDER_SCALE, 129 * RENDER_SCALE, 9, 3);
    ctx.fillRect(181 * RENDER_SCALE, 144 * RENDER_SCALE, 11, 3);

    // Warm beveled stepping stones linking Pier -> Swing -> Clearing -> Camp
    const stones = [
      [196, 134],
      [208, 128],
      [221, 120],
      [234, 114],
      [246, 108],
      [286, 118],
      [302, 126],
      [318, 132],
      [338, 140],
      [354, 147],
    ];
    for (const [sx, sy] of stones) {
      const fx = Math.round(sx * RENDER_SCALE);
      const fy = Math.round(sy * RENDER_SCALE);
      ctx.fillStyle = '#8b97a6';
      ctx.fillRect(fx - 4, fy - 1, 9, 5);
      ctx.fillStyle = '#b4c0cc';
      ctx.fillRect(fx - 3, fy - 2, 7, 4);
      ctx.fillStyle = '#d3dce6';
      ctx.fillRect(fx - 2, fy - 2, 4, 2);
    }

    // Fine slender winter grass tufts scattered organically across meadow clearing
    for (let i = 0; i < 88; i++) {
      const wx = 188 + seededNoise(i * 9.3) * 180;
      const wy = 52 + seededNoise(i * 15.1) * 184;
      if (getLakeField(wx, wy) > 1.08 && Math.hypot(wx - CAMP_FIRE_X, wy - CAMP_FIRE_Y) > 26) {
        const gx = Math.round(wx * RENDER_SCALE);
        const gy = Math.round(wy * RENDER_SCALE);
        ctx.fillStyle = i % 3 === 0 ? '#699173' : '#85ab88';
        ctx.fillRect(gx, gy, 1, 3);
        ctx.fillRect(gx + 2, gy - 1, 1, 4);
        if (i % 4 === 0) {
          ctx.fillStyle = '#dce9df';
          ctx.fillRect(gx + 1, gy, 1, 1);
        }
      }
    }

    // Cattails / reeds on the frosty lake shoreline (fine 1px stems & 2px seed heads)
    const reeds = [
      [38, 172],
      [42, 176],
      [48, 188],
      [148, 198],
      [154, 194],
      [54, 78],
      [60, 74],
    ];
    for (const [rx, ry] of reeds) {
      const fx = Math.round(rx * RENDER_SCALE);
      const fy = Math.round(ry * RENDER_SCALE);
      ctx.fillStyle = '#6c7a57';
      ctx.fillRect(fx, fy - 8, 1, 9);
      ctx.fillRect(fx + 3, fy - 6, 1, 7);
      ctx.fillStyle = '#73482e';
      ctx.fillRect(fx, fy - 10, 2, 4);
    }

    // Delicate worn earth grains beneath the swing seats (fine 1x1 speckles in 960x540 space)
    for (let cx = (SWING_ANCHOR_X - 10) * RENDER_SCALE; cx <= (SWING_ANCHOR_X + 10) * RENDER_SCALE; cx++) {
      for (let cy = (SWING_ANCHOR_Y - 5) * RENDER_SCALE; cy <= (SWING_ANCHOR_Y + 12) * RENDER_SCALE; cy++) {
        const wx = cx / RENDER_SCALE;
        const wy = cy / RENDER_SCALE;
        const d = Math.hypot((wx - SWING_ANCHOR_X) / 11, (wy - (SWING_ANCHOR_Y + 3)) / 8);
        const n = seededNoise(cx * 1.3 + cy * 2.7);
        if (d < 0.85 && n > 0.56) {
          ctx.fillStyle = n > 0.82 ? '#a39179' : '#bcb09a';
          ctx.fillRect(cx, cy, 1, 1);
        }
      }
    }

    // Fine camp clearing pine-needles, tiny hearth pebbles & slender fallen twigs
    for (let i = 0; i < 58; i++) {
      const ang = seededNoise(i * 7.1) * Math.PI * 2;
      const rad = 11 + seededNoise(i * 11.3) * 19;
      const fx = Math.round((CAMP_FIRE_X + Math.cos(ang) * rad * 1.15) * RENDER_SCALE);
      const fy = Math.round((CAMP_FIRE_Y + Math.sin(ang) * rad * 0.82) * RENDER_SCALE);
      if (i % 5 === 0) {
        // Tiny beveled hearth pebble (3x2 fine pixels)
        ctx.fillStyle = '#737c88';
        ctx.fillRect(fx, fy, 3, 2);
        ctx.fillStyle = '#adb6c2';
        ctx.fillRect(fx, fy, 2, 1);
      } else if (i % 3 === 0) {
        // Slender fallen pine twig (4x1 fine pixels)
        ctx.fillStyle = '#75523a';
        ctx.fillRect(fx, fy, 4, 1);
      } else {
        // Delicate pine needle fleck (1x1 or 2x1 fine pixels)
        ctx.fillStyle = i % 2 === 0 ? '#917359' : '#bfa387';
        ctx.fillRect(fx, fy, i % 4 === 0 ? 2 : 1, 1);
      }
    }
  }

  private stampTrails(state: SimulationState, dt: number): boolean {
    const tCtx = this.trailCtx;
    let changed = state.pendingTrails.length > 0;

    for (const tr of state.pendingTrails) {
      const x1 = tr.x1 * RENDER_SCALE;
      const y1 = tr.y1 * RENDER_SCALE;
      const x2 = tr.x2 * RENDER_SCALE;
      const y2 = tr.y2 * RENDER_SCALE;

      if (tr.kind === 'skate') {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.max(0.01, Math.hypot(dx, dy));
        // Fine parallel skate blade spacing (~2.4 fine pixels = 1.2 world units)
        const px = (-dy / len) * 2.4;
        const py = (dx / len) * 2.4;

        // 1. Hairline cool glacial-ice groove refraction (+1 fine pixel below) — crisp, zero blur
        plotCrispPixelLine(
          tCtx,
          x1 + px,
          y1 + py + 1,
          x2 + px,
          y2 + py + 1,
          'rgba(114, 166, 204, 0.36)'
        );
        plotCrispPixelLine(
          tCtx,
          x1 - px,
          y1 - py + 1,
          x2 - px,
          y2 - py + 1,
          'rgba(114, 166, 204, 0.36)'
        );

        // 2. Razor-thin 1px pure frost-white carved skate blade lines!
        plotCrispPixelLine(tCtx, x1 + px, y1 + py, x2 + px, y2 + py, 'rgba(255, 255, 255, 0.94)');
        plotCrispPixelLine(tCtx, x1 - px, y1 - py, x2 - px, y2 - py, 'rgba(255, 255, 255, 0.94)');

        // 3. Occasional dainty 1x1 fine frost sparkle right next to carved blade arcs
        if (seededNoise(x2 * 7.3 + y2 * 11.1) > 0.62) {
          tCtx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          tCtx.fillRect(Math.round(x2 + px * 1.4), Math.round(y2 + py * 1.4), 1, 1);
        }
      } else {
        // Delicate fine snow boot footprints (2x2 fine pixels = 1x1 world unit)
        const px = -Math.sin(tr.angle) * 3.4;
        const py = Math.cos(tr.angle) * 3.4;
        const fx1 = Math.round(x2 + px);
        const fy1 = Math.round(y2 + py);
        const fx2 = Math.round(x1 - px);
        const fy2 = Math.round(y1 - py);

        tCtx.fillStyle = 'rgba(126, 158, 190, 0.44)';
        tCtx.fillRect(fx1, fy1, 2, 2);
        tCtx.fillRect(fx2, fy2, 2, 2);
        tCtx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        tCtx.fillRect(fx1, fy1 + 2, 2, 1);
        tCtx.fillRect(fx2, fy2 + 2, 2, 1);
      }
    }

    // Very slow, graceful melt so carved ice lines stay razor-sharp without turning muddy
    this.trailFadeAccum += dt;
    if (this.trailFadeAccum >= 0.65) {
      this.trailFadeAccum = 0;
      changed = true;
      tCtx.save();
      tCtx.globalCompositeOperation = 'destination-out';
      tCtx.fillStyle = 'rgba(0, 0, 0, 0.005)';
      tCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      tCtx.restore();
    }
    return changed;
  }

  private applyCameraTransform(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const { x, y, zoom } = state.camera;
    ctx.translate(CANVAS_W / 2, CANVAS_H / 2);
    ctx.scale(zoom * RENDER_SCALE, zoom * RENDER_SCALE);
    ctx.translate(-x, -y);
  }

  private drawShadow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
    alpha = 0.24
  ): void {
    ctx.fillStyle = `rgba(24, 38, 62, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(snapFine(x), snapFine(y + 1), Math.max(0.8, rx), Math.max(0.6, ry), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawStackedSpriteLive(
    ctx: CanvasRenderingContext2D,
    spriteKey: string,
    x: number,
    y: number,
    z: number,
    angle: number,
    sliceStep: number,
    minSlice = 0
  ): void {
    const baked = this.bakedSprites[spriteKey];
    if (!baked) return;
    const { def, canvases } = baked;
    const halfW = def.width / 2;
    const halfH = def.height / 2;

    for (let i = minSlice; i < canvases.length; i++) {
      ctx.save();
      ctx.translate(snapFine(x), snapFine(y - z - i * sliceStep));
      ctx.scale(1, 0.84);
      ctx.rotate(angle);
      ctx.drawImage(canvases[i], -halfW, -halfH);
      ctx.restore();
    }
  }

  private drawCharacter(ctx: CanvasRenderingContext2D, ch: CharacterState): void {
    let strideFrame: 0 | 1 | 2 = 0;
    if (ch.pose === 'walk' || ch.pose === 'skate' || ch.pose === 'kite_run' || ch.pose === 'spin') {
      const s = Math.sin(ch.stridePhase);
      if (s > 0.35) strideFrame = 1;
      else if (s < -0.35) strideFrame = 2;
    }

    const spriteKey = `char_${ch.id}_${strideFrame}`;
    const totalZ = ch.z + ch.bobOffset;

    // Ground drop shadow scaled dynamically by elevation height z
    const heightShrink = Math.max(0.42, 1 - totalZ * 0.024);
    const shadowAlpha = Math.max(0.08, 0.27 - totalZ * 0.007);
    this.drawShadow(ctx, ch.x, ch.y, 5.4 * heightShrink, 3.0 * heightShrink, shadowAlpha);

    const minSlice = ch.pose === 'camp_sit' || ch.pose === 'swing_sit' ? 1 : 0;
    this.drawStackedSpriteLive(ctx, spriteKey, ch.x, ch.y, totalZ, ch.angle, 1.05, minSlice);

    // Fine fluttering pixel scarf tail trailing behind neck
    const backX = -Math.cos(ch.angle);
    const backY = -Math.sin(ch.angle);
    const sideX = -backY;
    const sideY = backX;
    const wave = Math.sin(ch.scarfWave) * 1.4;
    const scarfColor = ch.id === 'a' ? '#d93d46' : '#f5efe4';
    const scarfTipColor = ch.id === 'a' ? '#a82632' : '#d9cebc';
    const neckZ = totalZ + 6.2;

    ctx.fillStyle = scarfColor;
    ctx.fillRect(
      snapFine(ch.x + backX * 4.4 + sideX * wave * 0.4 - 0.75),
      snapFine(ch.y + backY * 3.4 - neckZ),
      1.5,
      1.5
    );
    ctx.fillStyle = scarfTipColor;
    ctx.fillRect(
      snapFine(ch.x + backX * 6.2 + sideX * wave - 0.75),
      snapFine(ch.y + backY * 4.6 - neckZ + 0.8),
      1.5,
      1.5
    );

    // Slender marshmallow roasting sticks when sitting by campfire
    if (ch.pose === 'camp_sit') {
      const handX = ch.x + Math.cos(ch.angle) * 4;
      const handY = ch.y + Math.sin(ch.angle) * 3 - (totalZ + 5.2);
      const bob = Math.sin(ch.roastPhase) * 1.0;
      const tipX = CAMP_FIRE_X + (ch.id === 'a' ? -3 : 3);
      const tipY = CAMP_FIRE_Y - 7.5 + bob;

      // Crisp 0.5-world-unit (1 fine pixel) slender wooden skewer
      const steps = Math.max(12, Math.ceil(Math.hypot(tipX - handX, tipY - handY) * RENDER_SCALE));
      ctx.fillStyle = '#755033';
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        ctx.fillRect(
          snapFine(handX + (tipX - handX) * t),
          snapFine(handY + (tipY - handY) * t),
          0.5,
          0.5
        );
      }

      // Plump fine-pixel toasted marshmallow
      const mx = snapFine(tipX);
      const my = snapFine(tipY);
      ctx.fillStyle = '#fffaf0';
      ctx.fillRect(mx - 1, my - 1, 2.5, 1.5);
      ctx.fillStyle = '#e6af63';
      ctx.fillRect(mx + 1, my - 1, 0.5, 1.5);
      ctx.fillStyle = '#d49448';
      ctx.fillRect(mx - 0.5, my + 0.5, 1.5, 0.5);
    }
  }

  private drawSwingSeatAndRopes(
    ctx: CanvasRenderingContext2D,
    seatOffsetX: number,
    swingAngle: number,
    state: SimulationState
  ): void {
    const sw = state.swing;
    const beamX = sw.anchorX + seatOffsetX;
    const beamTopY = sw.anchorY - sw.beamZ;
    const seatY = sw.anchorY + Math.sin(swingAngle) * sw.ropeLength;
    const seatZ = 2.0 + (1 - Math.cos(swingAngle)) * sw.ropeLength;
    const seatScreenY = seatY - seatZ;

    const shrink = Math.max(0.5, 1 - seatZ * 0.02);
    this.drawShadow(ctx, beamX, seatY, 4.4 * shrink, 2.2 * shrink, 0.16);

    // Fine 0.5-world-unit (1 fine pixel) braided hemp ropes
    const topY = snapFine(beamTopY);
    const botY = snapFine(seatScreenY);
    const leftX = snapFine(beamX - 3.2);
    const rightX = snapFine(beamX + 3.2);
    const stepDir = botY >= topY ? 0.5 : -0.5;
    let idx = 0;
    for (let ry = topY; stepDir > 0 ? ry <= botY + 0.01 : ry >= botY - 0.01; ry += stepDir) {
      ctx.fillStyle = idx % 2 === 0 ? '#a88860' : '#6e5336';
      ctx.fillRect(leftX, ry, 0.5, 0.5);
      ctx.fillRect(rightX, ry, 0.5, 0.5);
      idx++;
    }

    // Delicate dark-iron rope rings at the seat edges
    ctx.fillStyle = '#424b59';
    ctx.fillRect(leftX, botY - 0.5, 0.5, 1);
    ctx.fillRect(rightX, botY - 0.5, 0.5, 1);

    // Finely carved wooden swing seat (19x5 fine pixels) with smooth wood bevel & grain
    const sx = snapFine(beamX - 4.5);
    const sy = snapFine(seatScreenY - 1);
    ctx.fillStyle = '#5c3a22';
    ctx.fillRect(sx, sy + 1.5, 9.5, 1);
    ctx.fillStyle = '#996740';
    ctx.fillRect(sx, sy, 9.5, 1.5);
    ctx.fillStyle = '#cfa06e';
    ctx.fillRect(sx + 0.5, sy, 8.5, 0.5);
    // Subtle fine wood-grain lines
    ctx.fillStyle = '#754b2c';
    ctx.fillRect(sx + 2, sy + 0.5, 1.5, 0.5);
    ctx.fillRect(sx + 6, sy + 1, 2, 0.5);
  }

  private drawCampfireFlames(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const t = state.time;
    const x = CAMP_FIRE_X;
    const y = CAMP_FIRE_Y;
    const f1 = Math.sin(t * 14) * 1.0;
    const f2 = Math.cos(t * 19 + 1.1) * 0.9;
    const hBoost = Math.sin(t * 9.5) * 1.4;

    // Warm crimson ember outer halo (fine 0.5-unit steps)
    ctx.fillStyle = '#c93c1c';
    ctx.fillRect(snapFine(x - 3.5), snapFine(y - 7.5), 7.5, 3);
    ctx.fillRect(snapFine(x - 2.5 + f1 * 0.35), snapFine(y - 10 - hBoost * 0.3), 5.5, 3);

    // Lively tangerine outer flame tongues
    ctx.fillStyle = '#f26526';
    ctx.fillRect(snapFine(x - 3), snapFine(y - 8.5), 6.5, 4);
    ctx.fillRect(snapFine(x - 2 + f1 * 0.45), snapFine(y - 11.5 - hBoost * 0.4), 4.5, 3.5);
    ctx.fillRect(snapFine(x - 1 + f2 * 0.55), snapFine(y - 14 - hBoost * 0.55), 2.5, 2.5);
    ctx.fillRect(snapFine(x + f1 * 0.8), snapFine(y - 15.5 - hBoost * 0.7), 1, 1.5);
    ctx.fillRect(snapFine(x - 2.5 + f2 * 0.5), snapFine(y - 12.5 - hBoost * 0.35), 1, 1.5);

    // Rich golden-amber flame heart
    ctx.fillStyle = '#ffb538';
    ctx.fillRect(snapFine(x - 2), snapFine(y - 8.5), 4.5, 3.5);
    ctx.fillRect(snapFine(x - 1 + f1 * 0.35), snapFine(y - 11.5 - hBoost * 0.35), 2.5, 3);
    ctx.fillRect(snapFine(x + f2 * 0.35), snapFine(y - 13 - hBoost * 0.45), 1, 1.5);

    // Bright incandescent cream-white core
    ctx.fillStyle = '#fff6c2';
    ctx.fillRect(snapFine(x - 1), snapFine(y - 8), 2.5, 2.5);
    ctx.fillRect(snapFine(x - 0.5 + f2 * 0.25), snapFine(y - 9.5), 1, 1.5);
  }

  private drawKiteAndString(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const kite = state.kite;
    if (!kite.active) return;

    const holder = state.chars[0];
    const handX = holder.x + Math.cos(holder.angle) * 3.5;
    const handY = holder.y + Math.sin(holder.angle) * 2 - (holder.z + holder.bobOffset + 6.5);
    const kiteScreenX = kite.x;
    const kiteScreenY = kite.y - kite.z;

    // Ground shadow cast beneath soaring kite
    this.drawShadow(ctx, kite.x, kite.y, 4.4, 2.2, 0.15);

    // Tiny wooden twine spool held in Milo's mitten (3x3 fine pixels)
    ctx.fillStyle = '#6b4528';
    ctx.fillRect(snapFine(handX - 0.5), snapFine(handY - 0.5), 1.5, 1.5);
    ctx.fillStyle = '#f5ecd9';
    ctx.fillRect(snapFine(handX), snapFine(handY - 0.5), 0.5, 1.5);

    // Razor-thin 0.5-world-unit (1 fine pixel) curved kite twine from spool to kite center knot
    const midX = (handX + kiteScreenX) * 0.5 + 3;
    const midY = (handY + kiteScreenY) * 0.5 + kite.stringSlack;
    const stringColor =
      state.lighting.nightWeight > 0.5
        ? 'rgba(226, 238, 255, 0.72)'
        : 'rgba(72, 82, 102, 0.68)';
    ctx.fillStyle = stringColor;
    const steps = Math.max(
      28,
      Math.ceil(Math.hypot(kiteScreenX - handX, kiteScreenY - handY) * RENDER_SCALE * 1.4)
    );
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const omt = 1 - t;
      const px = omt * omt * handX + 2 * omt * t * midX + t * t * kiteScreenX;
      const py = omt * omt * handY + 2 * omt * t * midY + t * t * kiteScreenY;
      ctx.fillRect(snapFine(px), snapFine(py), 0.5, 0.5);
    }

    // Delicate fine-pixel fluttering ribbon tail (1 fine pixel cream ribbon + soft shadow)
    const tailAnchorX = kiteScreenX;
    const tailAnchorY = kiteScreenY + 8;
    const ribbonPoints: Array<[number, number]> = [[tailAnchorX, tailAnchorY]];
    for (let i = 0; i < kite.tail.length; i++) {
      const node = kite.tail[i];
      ribbonPoints.push([node.x, node.y - node.z]);
    }

    for (let i = 0; i < ribbonPoints.length - 1; i++) {
      const [ax, ay] = ribbonPoints[i];
      const [bx, by] = ribbonPoints[i + 1];
      const segSteps = Math.max(6, Math.ceil(Math.hypot(bx - ax, by - ay) * RENDER_SCALE * 1.4));
      for (let s = 0; s <= segSteps; s++) {
        const t = s / segSteps;
        const rx = snapFine(ax + (bx - ax) * t);
        const ry = snapFine(ay + (by - ay) * t);
        ctx.fillStyle = 'rgba(62, 52, 76, 0.42)';
        ctx.fillRect(rx, ry + 0.5, 0.5, 0.5);
        ctx.fillStyle = '#fff7e8';
        ctx.fillRect(rx, ry, 0.5, 0.5);
      }
    }

    // Dainty fine-pixel ribbon bows (5x3 fine pixels = 2.5x1.5 world units)
    const bowColors = ['#eb5362', '#f4bc36', '#4798cc'];
    const bowHi = ['#ffa3ab', '#ffe89c', '#94d5fa'];
    for (let i = 1; i < kite.tail.length; i += 2) {
      const node = kite.tail[i];
      const bx = snapFine(node.x);
      const by = snapFine(node.y - node.z);
      ctx.fillStyle = '#3d334a';
      ctx.fillRect(bx - 1.5, by - 1, 3, 2);
      ctx.fillStyle = bowColors[i % bowColors.length];
      ctx.fillRect(bx - 1, by - 0.5, 2, 1);
      ctx.fillStyle = bowHi[i % bowHi.length];
      ctx.fillRect(bx - 0.5, by - 0.5, 0.5, 0.5);
    }

    // Blit fine 27x35 diamond kite at 0.5 world scale (13.5x17.5 world units = 1:1 native fine pixels!)
    const kiteWorldW = this.kiteSpriteCanvas.width / RENDER_SCALE;
    const kiteWorldH = this.kiteSpriteCanvas.height / RENDER_SCALE;
    ctx.save();
    ctx.translate(snapFine(kiteScreenX), snapFine(kiteScreenY));
    ctx.rotate(kite.bankAngle);
    ctx.drawImage(this.kiteSpriteCanvas, -kiteWorldW / 2, -6, kiteWorldW, kiteWorldH);
    ctx.restore();
  }

  private drawPixelHeart(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, alpha: number): void {
    // Crisp dainty 7x6 fine-pixel heart (3.5 x 3 world units)
    const px = snapFine(x);
    const py = snapFine(y);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(px - 1.5, py - 1, 1, 1);
    ctx.fillRect(px + 0.5, py - 1, 1, 1);
    ctx.fillRect(px - 1.5, py - 0.5, 3, 1);
    ctx.fillRect(px - 1, py + 0.5, 2, 0.5);
    ctx.fillRect(px - 0.5, py + 1, 1, 0.5);
    ctx.fillStyle = '#ffe0e7';
    ctx.fillRect(px - 1, py - 1, 0.5, 0.5);
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const l = state.lighting;
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      if (!p.active) continue;
      const sx = snapFine(p.x);
      const sy = snapFine(p.y - p.z * 0.45);

      if (p.kind === 'snow') {
        const snowAlpha = p.size > 1 ? 0.85 : 0.62;
        if (l.sunsetWeight > 0.45) {
          ctx.fillStyle = `rgba(255, 232, 200, ${snowAlpha})`;
        } else if (l.nightWeight > 0.45) {
          ctx.fillStyle = `rgba(205, 224, 250, ${snowAlpha * 0.88})`;
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${snowAlpha})`;
        }
        const fineSnowSz = p.size > 1 ? 1 : 0.5;
        ctx.fillRect(sx, sy, fineSnowSz, fineSnowSz);
        continue;
      }

      const lifeT = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - lifeT);
      const syWorld = snapFine(p.y - p.z);

      if (p.kind === 'heart') {
        const fadeIn = Math.min(1, p.life * 4);
        this.drawPixelHeart(ctx, p.x, syWorld, p.color, fadeIn * alpha);
      } else if (p.kind === 'ember') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.min(1, alpha * 1.2);
        ctx.fillRect(sx, syWorld, 0.5, 0.5);
        ctx.globalAlpha = 1;
      } else if (p.kind === 'smoke') {
        ctx.fillStyle = l.nightWeight > 0.4 ? '#8ea0bd' : '#e2e8f0';
        ctx.globalAlpha = alpha * 0.3;
        const sz = snapFine(p.size * 0.75 + lifeT * 1.8);
        ctx.fillRect(snapFine(sx - sz / 2), snapFine(syWorld - sz / 2), sz, sz);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha * 0.9;
        const fineSz = p.size * 0.5;
        ctx.fillRect(sx, syWorld, fineSz, fineSz);
        ctx.globalAlpha = 1;
      }
    }
  }

  private drawWarmGlowSprite(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    radius: number,
    alpha: number
  ): void {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(this.warmGlowCanvas, wx - radius, wy - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  private drawAtmosphericLighting(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const l = state.lighting;

    // 1. Screen-space Day / Sunset / Cozy Night atmosphere tint
    if (l.sunsetWeight > 0.01) {
      ctx.save();
      ctx.globalAlpha = l.sunsetWeight;
      ctx.drawImage(this.sunsetOverlayCanvas, 0, 0);
      ctx.restore();
    }

    if (l.nightWeight > 0.01) {
      ctx.fillStyle = `rgba(14, 26, 62, ${(l.nightWeight * 0.52).toFixed(3)})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // 2. World-space warm glowing pools using pre-baked radial light sprite
    ctx.save();
    this.applyCameraTransform(ctx, state);

    const fireAlpha = (0.2 + l.sunsetWeight * 0.36 + l.nightWeight * 0.62) * l.fireFlicker;
    const fireRadius = 46 + l.nightWeight * 22 + l.fireFlicker * 3;
    this.drawWarmGlowSprite(ctx, CAMP_FIRE_X, CAMP_FIRE_Y - 5, fireRadius, fireAlpha);

    const lampAlpha = l.sunsetWeight * 0.38 + l.nightWeight * 0.72;
    if (lampAlpha > 0.03) {
      this.drawWarmGlowSprite(ctx, TENT_X - 7, TENT_Y + 6, 28, lampAlpha * 0.75);
      this.drawWarmGlowSprite(ctx, LANTERN_X, LANTERN_Y - 12, 34, lampAlpha * 0.85);
    }
    ctx.restore();

    // 3. Cached frosted-glass edge vignette
    if (l.nightWeight > 0.5) {
      ctx.drawImage(this.vignetteNightCanvas, 0, 0);
    } else if (l.sunsetWeight > 0.5) {
      ctx.drawImage(this.vignetteSunsetCanvas, 0, 0);
    } else {
      ctx.drawImage(this.vignetteDayCanvas, 0, 0);
    }
  }

  public render(state: SimulationState, dt: number): void {
    // 1. Update persistent bottom trail buffer
    const trailsChanged = this.stampTrails(state, dt);
    const camMoved =
      Math.abs(state.camera.x - this.lastGroundCamX) > 0.04 ||
      Math.abs(state.camera.y - this.lastGroundCamY) > 0.04 ||
      Math.abs(state.camera.zoom - this.lastGroundZoom) > 0.002;

    // 2. Render Bottom Canvas (Static Ground + Persistent Fading Trails) only when changed
    if (trailsChanged || camMoved) {
      this.lastGroundCamX = state.camera.x;
      this.lastGroundCamY = state.camera.y;
      this.lastGroundZoom = state.camera.zoom;
      const gCtx = this.groundCtx;
      gCtx.save();
      gCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      this.applyCameraTransform(gCtx, state);
      gCtx.drawImage(this.baseTerrainCanvas, 0, 0, WORLD_W, WORLD_H);
      gCtx.drawImage(this.trailCanvas, 0, 0, WORLD_W, WORLD_H);
      gCtx.restore();
    }

    // 3. Render Top Canvas (Dynamic Y-Sorted Entities, Shadows, Kite, Campfire, Weather, Lighting)
    const eCtx = this.entityCtx;
    eCtx.save();
    eCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    this.applyCameraTransform(eCtx, state);

    // Twinkling fine pixel stars reflected softly across the frozen lake during Cozy Night
    if (state.lighting.nightWeight > 0.08) {
      for (const star of this.starSeeds) {
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 1.8 + star.phase));
        eCtx.fillStyle = `rgba(235, 244, 255, ${(state.lighting.nightWeight * tw * 0.78).toFixed(2)})`;
        eCtx.fillRect(star.x, star.y, star.size, star.size);
      }
    }

    const drawList: Array<{ sortY: number; draw: () => void }> = [];

    // Pre-baked 2x-fine volumetric static props
    for (const prop of state.props) {
      if (prop.spriteKey === 'swing_frame') {
        const posts = this.getOrBakeStaticProp(`${prop.id}_posts`, prop, 0, 11, true);
        const beam = this.getOrBakeStaticProp(`${prop.id}_beam`, prop, 12, 13, false);
        if (posts) {
          drawList.push({
            sortY: prop.y - 2,
            draw: () =>
              eCtx.drawImage(
                posts.canvas,
                snapFine(prop.x - posts.anchorX),
                snapFine(prop.y - posts.anchorY),
                posts.worldW,
                posts.worldH
              ),
          });
        }
        if (beam) {
          drawList.push({
            sortY: prop.y + 18,
            draw: () =>
              eCtx.drawImage(
                beam.canvas,
                snapFine(prop.x - beam.anchorX),
                snapFine(prop.y - beam.anchorY),
                beam.worldW,
                beam.worldH
              ),
          });
        }
      } else {
        const cached = this.getOrBakeStaticProp(prop.id, prop);
        if (cached) {
          drawList.push({
            sortY: prop.y,
            draw: () =>
              eCtx.drawImage(
                cached.canvas,
                snapFine(prop.x - cached.anchorX),
                snapFine(prop.y - cached.anchorY),
                cached.worldW,
                cached.worldH
              ),
          });
        }
      }
    }

    // Swing ropes & seats sorted dynamically by live Y position
    const seatAY = state.swing.anchorY + Math.sin(state.swing.angleA) * state.swing.ropeLength;
    const seatBY = state.swing.anchorY + Math.sin(state.swing.angleB) * state.swing.ropeLength;
    drawList.push({
      sortY: seatAY - 0.4,
      draw: () => this.drawSwingSeatAndRopes(eCtx, -5, state.swing.angleA, state),
    });
    drawList.push({
      sortY: seatBY - 0.4,
      draw: () => this.drawSwingSeatAndRopes(eCtx, 5, state.swing.angleB, state),
    });

    // Campfire animated flames
    drawList.push({
      sortY: CAMP_FIRE_Y + 0.5,
      draw: () => this.drawCampfireFlames(eCtx, state),
    });

    // Characters Milo & Pip (live 360-degree volumetric sprite stacking)
    for (const ch of state.chars) {
      drawList.push({
        sortY: ch.y + 0.2,
        draw: () => this.drawCharacter(eCtx, ch),
      });
    }

    // Fine hand-in-hand pixel link when spinning joyfully on the frozen lake
    if (state.skatingSpinning && state.activeScene === 'skating' && state.phase === 'performing') {
      const [a, b] = state.chars;
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      drawList.push({
        sortY: midY + 0.3,
        draw: () => {
          eCtx.strokeStyle = '#d93d46';
          eCtx.lineWidth = 1.25;
          eCtx.beginPath();
          eCtx.moveTo(snapFine(a.x), snapFine(a.y - 5.5));
          eCtx.lineTo(snapFine(midX), snapFine(midY - 5.5));
          eCtx.stroke();

          eCtx.strokeStyle = '#e8b339';
          eCtx.lineWidth = 1.25;
          eCtx.beginPath();
          eCtx.moveTo(snapFine(b.x), snapFine(b.y - 5.5));
          eCtx.lineTo(snapFine(midX), snapFine(midY - 5.5));
          eCtx.stroke();
        },
      });
    }

    drawList.sort((p, q) => p.sortY - q.sortY);
    for (const item of drawList) {
      item.draw();
    }

    this.drawKiteAndString(eCtx, state);
    this.drawParticles(eCtx, state);

    eCtx.restore();

    this.drawAtmosphericLighting(eCtx, state);
  }
}
