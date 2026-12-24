import type { SpriteStackDef } from './types';

/**
 * Pure programmatic pixel-art sprite-stack definitions (8–14 vertical slices each).
 * Orientation convention:
 *   - Column W-1 (right side of each string row) is the FRONT (+X when angle = 0).
 *   - Column 0 (left side) is the BACK (-X when angle = 0).
 *   - Row 0 is character's LEFT (-Y), Row H-1 is character's RIGHT (+Y).
 *   - Slice index 0 is bottom (ground level), highest index is top.
 */

function padGrid(rows: string[], sizeW: number, sizeH: number): string[] {
  const out: string[] = [];
  for (let y = 0; y < sizeH; y++) {
    const raw = rows[y] ?? '';
    if (raw.length >= sizeW) {
      out.push(raw.slice(0, sizeW));
    } else {
      out.push(raw + '.'.repeat(sizeW - raw.length));
    }
  }
  return out;
}

function makeCircleSlice(
  w: number,
  h: number,
  rx: number,
  ry: number,
  fill: string,
  edge?: string,
  cxOffset = 0,
  cyOffset = 0
): string[] {
  const cx = (w - 1) / 2 + cxOffset;
  const cy = (h - 1) / 2 + cyOffset;
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      const dx = (x - cx) / Math.max(0.5, rx);
      const dy = (y - cy) / Math.max(0.5, ry);
      const d = dx * dx + dy * dy;
      if (d <= 1.0) {
        if (edge && d > 0.62) {
          row += edge;
        } else {
          row += fill;
        }
      } else {
        row += '.';
      }
    }
    rows.push(row);
  }
  return rows;
}

function buildCharacterStack(variant: 'a' | 'b', strideVariant: 0 | 1 | 2): SpriteStackDef {
  // 13x13 grid, 13 vertical slices (0..12)
  // Palette keys:
  // k = dark outline/boot/eye, s = skate blade/silver, p = pants, c = coat main, C = coat shade,
  // t = trim/knit stripe, f = scarf main, F = scarf shade, m = mitten,
  // S = skin, r = rosy cheek, h = hair, b = beanie main, B = beanie rib/shade, w = pom-pom white
  const paletteA: Record<string, string> = {
    k: '#23202a',
    s: '#dce9f2',
    p: '#38465e',
    c: '#2d3f63',
    C: '#1f2d49',
    t: '#f2ece1',
    f: '#d93d46',
    F: '#a82632',
    m: '#c93b45',
    S: '#f9d4be',
    r: '#f09494',
    h: '#4a3126',
    b: '#d93d46',
    B: '#ad2833',
    w: '#fbf8f2',
  };

  const paletteB: Record<string, string> = {
    k: '#242029',
    s: '#dce9f2',
    p: '#493c52',
    c: '#5596bd',
    C: '#3a7499',
    t: '#f5ebd6',
    f: '#f5efe4',
    F: '#d9cebc',
    m: '#e8b339',
    S: '#fae0c8',
    r: '#f29b9b',
    h: '#5c3a28',
    b: '#e8b339',
    B: '#c48d21',
    w: '#fffaf0',
  };

  // Stride offsets for slices 0 & 1 (left/right boots)
  const feetSlice0 =
    strideVariant === 0
      ? [
          '.............',
          '.............',
          '.............',
          '.....ks......',
          '.....kks.....',
          '.............',
          '.............',
          '.............',
          '.....kks.....',
          '.....ks......',
          '.............',
          '.............',
          '.............',
        ]
      : strideVariant === 1
      ? [
          '.............',
          '.............',
          '.............',
          '......kks....',
          '......kks....',
          '.............',
          '.............',
          '.............',
          '....kks......',
          '....ks.......',
          '.............',
          '.............',
          '.............',
        ]
      : [
          '.............',
          '.............',
          '.............',
          '....ks.......',
          '....kks......',
          '.............',
          '.............',
          '.............',
          '......kks....',
          '......kks....',
          '.............',
          '.............',
          '.............',
        ];

  const feetSlice1 =
    strideVariant === 0
      ? [
          '.............',
          '.............',
          '.............',
          '.....kk......',
          '.....kk......',
          '.............',
          '.............',
          '.............',
          '.....kk......',
          '.....kk......',
          '.............',
          '.............',
          '.............',
        ]
      : strideVariant === 1
      ? [
          '.............',
          '.............',
          '.............',
          '......kk.....',
          '......kk.....',
          '.............',
          '.............',
          '.............',
          '....kk.......',
          '....kk.......',
          '.............',
          '.............',
          '.............',
        ]
      : [
          '.............',
          '.............',
          '.............',
          '....kk.......',
          '....kk.......',
          '.............',
          '.............',
          '.............',
          '......kk.....',
          '......kk.....',
          '.............',
          '.............',
          '.............',
        ];

  const slices: string[][] = [
    // 0: Boots & skate runners
    feetSlice0,
    // 1: Upper boots
    feetSlice1,
    // 2: Pants
    [
      '.............',
      '.............',
      '.............',
      '....pppp.....',
      '....pppp.....',
      '....pppp.....',
      '....pppp.....',
      '....pppp.....',
      '....pppp.....',
      '....pppp.....',
      '.............',
      '.............',
      '.............',
    ],
    // 3: Coat / sweater hem with cozy trim
    [
      '.............',
      '.............',
      '....CCCCC....',
      '...CCcccct...',
      '...Cccccct...',
      '...Cccccct...',
      '...Cccccct...',
      '...Cccccct...',
      '...Cccccct...',
      '...CCcccct...',
      '....CCCCC....',
      '.............',
      '.............',
    ],
    // 4: Coat torso + mittens on left/right sides
    [
      '.............',
      '.....mm......',
      '...mCCCCCm...',
      '...Ccccccc...',
      '...Ccccccc...',
      '...Ccccccc...',
      '...Ccccccc...',
      '...Ccccccc...',
      '...Ccccccc...',
      '...Ccccccc...',
      '...mCCCCCm...',
      '.....mm......',
      '.............',
    ],
    // 5: Upper shoulders + knit pattern stripe
    [
      '.............',
      '.............',
      '....CCCCC....',
      '...Cctttcc...',
      '...Cctttcc...',
      '...Cctttcc...',
      '...Cctttcc...',
      '...Cctttcc...',
      '...Cctttcc...',
      '...Cctttcc...',
      '....CCCCC....',
      '.............',
      '.............',
    ],
    // 6: Cozy wrapped scarf + trailing tail on back-left
    [
      '.............',
      '.............',
      '...Fffff.....',
      '..FFfffff....',
      '.FF.Ffffff...',
      '....Ffffff...',
      '....Ffffff...',
      '....Ffffff...',
      '....Ffffff...',
      '....Fffff....',
      '.....fff.....',
      '.............',
      '.............',
    ],
    // 7: Lower head — warm chin + rosy cheeks on front corners
    [
      '.............',
      '.............',
      '.............',
      '....hhSSS....',
      '...hhSSSSr...',
      '...hSSSSSS...',
      '...hSSSSSS...',
      '...hSSSSSS...',
      '...hhSSSSr...',
      '....hhSSS....',
      '.............',
      '.............',
      '.............',
    ],
    // 8: Mid head — expressive pixel eyes on front + warm hair back
    [
      '.............',
      '.............',
      '.............',
      '....hhSSS....',
      '...hhSSSkS...',
      '...hhSSSSS...',
      '...hhSSSSS...',
      '...hhSSSSS...',
      '...hhSSSkS...',
      '....hhSSS....',
      '.............',
      '.............',
      '.............',
    ],
    // 9: Forehead & ribbed beanie cuff
    [
      '.............',
      '.............',
      '....BBBBB....',
      '...BbbbbbB...',
      '...BbbbbbB...',
      '...BbbbbbB...',
      '...BbbbbbB...',
      '...BbbbbbB...',
      '...BbbbbbB...',
      '...BbbbbbB...',
      '....BBBBB....',
      '.............',
      '.............',
    ],
    // 10: Knit beanie crown
    [
      '.............',
      '.............',
      '.............',
      '....BBbbb....',
      '...Bbbbbbb...',
      '...Bbbbbbb...',
      '...Bbbbbbb...',
      '...Bbbbbbb...',
      '...Bbbbbbb...',
      '....BBbbb....',
      '.............',
      '.............',
      '.............',
    ],
    // 11: Beanie dome top
    [
      '.............',
      '.............',
      '.............',
      '.............',
      '....Bbbbb....',
      '....bbbbb....',
      '....bbbbb....',
      '....bbbbb....',
      '....Bbbbb....',
      '.............',
      '.............',
      '.............',
      '.............',
    ],
    // 12: Fluffy pom-pom!
    [
      '.............',
      '.............',
      '.............',
      '.............',
      '.............',
      '.....www.....',
      '.....www.....',
      '.....www.....',
      '.............',
      '.............',
      '.............',
      '.............',
      '.............',
    ],
  ];

  return {
    key: `char_${variant}_${strideVariant}`,
    width: 13,
    height: 13,
    sliceStep: 1.05,
    slices,
    palette: variant === 'a' ? paletteA : paletteB,
  };
}

function buildPineTree(tall: boolean): SpriteStackDef {
  const size = tall ? 19 : 15;
  const palette: Record<string, string> = {
    t: '#5c3c28',
    T: '#42291a',
    d: '#1f4239',
    g: '#2c5c4b',
    l: '#3d785e',
    s: '#eaf4fa',
    S: '#cfe3f0',
  };

  const slices: string[][] = [];
  // Trunk slices (0, 1, 2)
  const trunkR = tall ? 1.8 : 1.5;
  for (let i = 0; i < (tall ? 3 : 2); i++) {
    slices.push(makeCircleSlice(size, size, trunkR, trunkR, 't', 'T'));
  }

  // Layered evergreen tiers with snowy tips!
  const tiers = tall
    ? [
        { r: 7.4, fill: 'd', edge: 'g' },
        { r: 7.0, fill: 'g', edge: 'l' },
        { r: 6.2, fill: 'g', edge: 's' },
        { r: 5.5, fill: 'd', edge: 'g' },
        { r: 5.0, fill: 'g', edge: 'l' },
        { r: 4.4, fill: 'g', edge: 's' },
        { r: 3.8, fill: 'd', edge: 'l' },
        { r: 3.2, fill: 'g', edge: 's' },
        { r: 2.5, fill: 'l', edge: 's' },
        { r: 1.8, fill: 's', edge: 'S' },
        { r: 1.1, fill: 's', edge: 's' },
      ]
    : [
        { r: 5.8, fill: 'd', edge: 'g' },
        { r: 5.4, fill: 'g', edge: 'l' },
        { r: 4.8, fill: 'g', edge: 's' },
        { r: 4.2, fill: 'd', edge: 'g' },
        { r: 3.6, fill: 'g', edge: 's' },
        { r: 2.9, fill: 'g', edge: 'l' },
        { r: 2.3, fill: 'l', edge: 's' },
        { r: 1.6, fill: 's', edge: 'S' },
        { r: 0.9, fill: 's', edge: 's' },
      ];

  for (let i = 0; i < tiers.length; i++) {
    const tier = tiers[i];
    // Star-ish scalloped evergreen bough shape
    const cx = (size - 1) / 2;
    const cy = (size - 1) / 2;
    const rows: string[] = [];
    for (let y = 0; y < size; y++) {
      let row = '';
      for (let x = 0; x < size; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const ang = Math.atan2(dy, dx);
        const dist = Math.hypot(dx, dy);
        const scallop = 1 + 0.14 * Math.sin(ang * 5 + i * 0.9);
        const maxR = tier.r * scallop;
        if (dist <= maxR) {
          if (dist > maxR * 0.72) {
            row += tier.edge;
          } else {
            row += tier.fill;
          }
        } else {
          row += '.';
        }
      }
      rows.push(row);
    }
    slices.push(rows);
  }

  return {
    key: tall ? 'pine_tall' : 'pine_med',
    width: size,
    height: size,
    sliceStep: 1.25,
    slices,
    palette,
  };
}

function buildTentStack(): SpriteStackDef {
  // 27 wide x 25 deep, 14 vertical slices — fine woven cream & terracotta canvas with clean warm seams
  const w = 27;
  const h = 25;
  const palette: Record<string, string> = {
    k: '#6b493b', // soft stitched seam (no harsh black speckle)
    w: '#7d5438', // warm timber ridge pole
    W: '#593924', // shaded timber pole
    c: '#f5ecd9', // sunlit cream canvas
    C: '#e6d8be', // subtle weave cream
    a: '#d6c4a5', // shaded side cream
    r: '#cc5e47', // warm terracotta stripe
    R: '#b54b36', // subtle terracotta weave
    q: '#993b29', // shaded side terracotta
    g: '#355c4c', // pine waterproof base trim
    G: '#28473b', // shaded base trim
    d: '#231f2b', // cozy dark interior doorway
    b: '#cc7852', // folded blanket inside doorway
    l: '#ffd880', // warm glowing tent lantern
    s: '#f4f9fe', // crisp snow cap
    S: '#d6e6f2', // shaded snow cap
  };

  const slices: string[][] = [];
  const totalSlices = 14;
  for (let z = 0; z < totalSlices; z++) {
    const t = z / (totalSlices - 1);
    const halfSpanY = Math.max(0.85, (1 - t) * 10.4);
    const cy = (h - 1) / 2;
    const rows: string[] = [];
    for (let y = 0; y < h; y++) {
      let row = '';
      const dy = Math.abs(y - cy);
      for (let x = 0; x < w; x++) {
        // Timber ridge-pole finials protruding cleanly at x=2 and x=24 near top
        if ((x === 2 || x === 24) && z >= totalSlices - 3 && z <= totalSlices - 2 && dy <= 0.8) {
          row += z === totalSlices - 2 ? 'w' : 'W';
          continue;
        }
        if (x < 3 || x > 23 || dy > halfSpanY) {
          row += '.';
          continue;
        }

        const isOuterY = dy > halfSpanY - 1.15;
        const isBack = x <= 4;
        const isFront = x >= 22;

        // Recessed front triangular entrance (+X face) with warm interior lantern
        if (x >= 19 && z < 9 && dy < (9 - z) * 0.64) {
          if (x === 23) {
            row += dy > (9 - z) * 0.48 ? 'c' : '.';
          } else if (x === 22 && dy > (9 - z) * 0.52) {
            row += 'k';
          } else if (z >= 1 && z <= 4 && dy < 1.5 && x === 19) {
            row += 'l';
          } else if (z === 0 && dy < 3.0) {
            row += 'b';
          } else {
            row += 'd';
          }
          continue;
        }

        if (z === totalSlices - 1) {
          row += x % 5 === 0 ? 'S' : 's';
        } else if (z >= totalSlices - 3 && (isOuterY || dy < 1.3)) {
          row += y < cy ? 's' : 'S';
        } else if (isBack || isFront) {
          if (dy < 1.1) {
            row += 'w';
          } else {
            row += y < cy ? 'C' : 'a';
          }
        } else if (z <= 1 && isOuterY) {
          row += y < cy ? 'g' : 'G';
        } else {
          // Smooth, refined striped canvas weave (no harsh checkerboard noise!)
          const mod = (x - 3) % 6;
          const subtleWeave = (x + z) % 3 === 0;
          if (mod < 2) {
            if (y < cy) {
              row += subtleWeave ? 'R' : 'r';
            } else {
              row += subtleWeave ? 'q' : 'R';
            }
          } else {
            if (y < cy) {
              row += subtleWeave ? 'C' : 'c';
            } else {
              row += subtleWeave ? 'a' : 'C';
            }
          }
        }
      }
      rows.push(row);
    }
    slices.push(rows);
  }

  return {
    key: 'tent',
    width: w,
    height: h,
    sliceStep: 1.25,
    slices,
    palette,
  };
}

function buildSwingFrameStack(): SpriteStackDef {
  // 29 wide x 19 deep, 14 slices — smooth refined cedar timber with neat iron brackets & snow cap
  const w = 29;
  const h = 19;
  const palette: Record<string, string> = {
    k: '#4f311d', // soft wood shadow
    W: '#6b4429', // dark timber
    w: '#8f5f3d', // warm cedar mid-tone
    h: '#b37e54', // sunlit wood grain
    g: '#cfa074', // top highlight
    i: '#3b4352', // neat dark iron bracket
    m: '#6d7a8f', // iron highlight
    s: '#f2f8fd', // snow cap on beam
    S: '#d4e5f2', // shaded snow edge
  };

  const slices: string[][] = [];
  const totalSlices = 14;
  const cy = (h - 1) / 2;

  for (let z = 0; z < totalSlices; z++) {
    const t = z / (totalSlices - 1);
    const splay = Math.round((1 - t) * 7);
    const rows: string[] = [];

    for (let y = 0; y < h; y++) {
      let row = '';
      for (let x = 0; x < w; x++) {
        if (z >= 12) {
          if (x >= 2 && x <= 26 && Math.abs(y - cy) <= 1) {
            const isIronJoint = x === 3 || x === 4 || x === 24 || x === 25;
            if (z === 13) {
              if (isIronJoint) {
                row += y === cy ? 'm' : 'i';
              } else if (Math.abs(y - cy) === 0 && x >= 5 && x <= 23) {
                row += x % 6 === 0 ? 'S' : 's';
              } else if (y < cy) {
                row += x % 5 === 0 ? 'g' : 'h';
              } else {
                row += 'W';
              }
            } else {
              if (isIronJoint) {
                row += 'i';
              } else if (y < cy) {
                row += 'h';
              } else if (y > cy) {
                row += 'k';
              } else {
                row += 'w';
              }
            }
          } else {
            row += '.';
          }
          continue;
        }

        if (z === 11 && Math.abs(y - cy) <= 0 && (x === 9 || x === 13 || x === 15 || x === 19)) {
          row += 'i';
          continue;
        }

        const isLeftPost = x === 3 || x === 4;
        const isRightPost = x === 24 || x === 25;
        const atSplayY =
          Math.abs(y - (cy - splay)) <= 0.6 || Math.abs(y - (cy + splay)) <= 0.6;
        const isSideBrace =
          z === 6 && (isLeftPost || isRightPost) && Math.abs(y - cy) <= splay;

        if ((isLeftPost || isRightPost) && (atSplayY || isSideBrace)) {
          if (z === 6 && atSplayY) {
            row += 'i';
          } else if (isSideBrace && !atSplayY) {
            row += 'h';
          } else {
            const litSide = x === 3 || x === 24;
            row += litSide ? (z % 4 === 0 ? 'h' : 'w') : 'W';
          }
        } else {
          row += '.';
        }
      }
      rows.push(row);
    }
    slices.push(rows);
  }

  return {
    key: 'swing_frame',
    width: w,
    height: h,
    sliceStep: 1.35,
    slices,
    palette,
  };
}

function buildCampfireRingStack(): SpriteStackDef {
  // 17x17, 8 slices — sculpted river stones with soft crevices, firelit inner rim & glowing coals
  const size = 17;
  const palette: Record<string, string> = {
    k: '#424957', // soft stone crevice
    r: '#808a99', // river stone mid
    l: '#a8b3c2', // sunlit stone top
    R: '#5f6878', // shaded stone
    f: '#cf8250', // firelit inner stone glow
    s: '#eaf3fa', // light frost on outer stones
    a: '#383033', // ash pit
    c: '#c24321', // deep ember
    e: '#f5712a', // bright coal
    g: '#ffd36b', // hot ember core
    w: '#73472b', // firewood
    W: '#4c2c19', // charred log
    h: '#9c6842', // wood highlight
  };

  const cx = 8;
  const cy = 8;
  const slices: string[][] = [];

  for (let z = 0; z < 8; z++) {
    const rows: string[] = [];
    for (let y = 0; y < size; y++) {
      let row = '';
      for (let x = 0; x < size; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);

        if (z <= 3) {
          const stoneWave = Math.sin(ang * 8);
          const stoneBump = 0.45 * stoneWave;
          const inRing = dist >= 5.0 + stoneBump && dist <= 7.3 + stoneBump;
          if (inRing) {
            if (Math.abs(stoneWave) < 0.14 && z >= 1) {
              row += 'k';
            } else if (dist < 5.7 + stoneBump && z >= 1) {
              row += z === 2 ? 'f' : 'r';
            } else if (z === 3 && stoneWave > 0.4) {
              row += dist > 6.6 ? 's' : 'l';
            } else if (z === 3) {
              row += dy > 0 ? 'r' : 'l';
            } else {
              row += dy > 0.6 ? 'R' : 'r';
            }
          } else if (dist < 4.6 && z === 0) {
            row += dist < 1.9 ? 'g' : dist < 3.1 ? 'e' : dist < 3.9 ? 'c' : 'a';
          } else if (dist < 3.8 && z === 1) {
            row += (x + y) % 4 === 0 ? 'g' : (x + y) % 2 === 0 ? 'e' : 'c';
          } else if (z >= 1 && z <= 3 && dist < 4.3 && (Math.abs(dx - dy) < 1.2 || Math.abs(dx + dy) < 1.2)) {
            row += z === 3 ? 'h' : 'w';
          } else {
            row += '.';
          }
        } else if (z <= 5) {
          const onDiag1 = Math.abs(dx - dy) < 1.0 && dist < 4.4 - (z - 3) * 0.8;
          const onDiag2 = Math.abs(dx + dy) < 1.0 && dist < 4.4 - (z - 3) * 0.8;
          if (onDiag1 || onDiag2) {
            row += z === 5 && dist < 1.8 ? 'e' : (x + y) % 2 === 0 ? 'w' : 'W';
          } else {
            row += '.';
          }
        } else {
          if (dist < 1.6 && (Math.abs(dx) <= 1 || Math.abs(dy) <= 1)) {
            row += z === 7 ? 'g' : 'e';
          } else {
            row += '.';
          }
        }
      }
      rows.push(row);
    }
    slices.push(rows);
  }

  return {
    key: 'campfire_ring',
    width: size,
    height: size,
    sliceStep: 0.9,
    slices,
    palette,
  };
}

function buildLogBenchStack(): SpriteStackDef {
  // 25 wide x 11 deep, 8 slices — warm smooth cedar bark, growth-ring cut ends, tiny red camp mug
  const w = 25;
  const h = 11;
  const palette: Record<string, string> = {
    k: '#4f301d', // soft bark groove
    B: '#664028', // dark bark
    b: '#845638', // warm cedar bark
    h: '#ab7750', // sunlit top bark
    c: '#ebd3ab', // cut heartwood
    r: '#c79c6b', // growth ring
    m: '#5a825e', // subtle moss
    s: '#f2f8fd', // snow dusting
    S: '#d6e6f2', // snow edge
    u: '#c94c44', // tiny red enamel camp mug
    U: '#f7f1e6', // mug rim
  };

  const slices: string[][] = [];
  for (let z = 0; z < 8; z++) {
    const rows: string[] = [];
    for (let y = 0; y < h; y++) {
      let row = '';
      for (let x = 0; x < w; x++) {
        if (z <= 2) {
          const onLeg = (x >= 4 && x <= 7) || (x >= 17 && x <= 20);
          const inY = y >= 3 && y <= 7;
          row += onLeg && inY ? (y >= 6 ? 'B' : 'b') : '.';
        } else {
          const radiusY = z === 3 || z === 7 ? 1.6 : z === 4 || z === 6 ? 2.6 : 3.2;
          const dy = Math.abs(y - 5);
          if (x >= 1 && x <= 23 && dy <= radiusY) {
            if (x === 1 || x === 23) {
              row += dy <= 0.8 && z === 5 ? 'r' : dy > 1.8 ? 'B' : (z + Math.round(dy)) % 2 === 0 ? 'c' : 'r';
            } else if (z === 7 && x >= 21 && x <= 22 && dy <= 0.8) {
              row += x === 21 ? 'u' : 'U';
            } else if (z === 7 && (x <= 4 || (x >= 18 && x <= 20))) {
              row += y > 5 ? 'S' : 's';
            } else if (z >= 6) {
              row += x % 4 === 0 ? 'b' : 'h';
            } else if (y > 5.6) {
              row += x % 5 === 0 ? 'k' : 'B';
            } else if ((x === 6 || x === 16) && z === 4 && dy < 1.5) {
              row += 'm';
            } else {
              row += x % 6 === 0 ? 'k' : 'b';
            }
          } else {
            row += '.';
          }
        }
      }
      rows.push(row);
    }
    slices.push(rows);
  }

  return {
    key: 'log_bench',
    width: w,
    height: h,
    sliceStep: 0.95,
    slices,
    palette,
  };
}

function buildSnowmanStack(): SpriteStackDef {
  // 13x13, 12 slices
  const size = 13;
  const palette: Record<string, string> = {
    w: '#f7fbff',
    s: '#d3e3f0',
    k: '#23202a',
    o: '#eb7a28', // carrot nose
    f: '#d94c4c', // scarf
    F: '#a82c32',
    h: '#344157', // tiny top hat
  };

  const slices: string[][] = [
    makeCircleSlice(size, size, 4.3, 4.3, 'w', 's'),
    makeCircleSlice(size, size, 4.8, 4.8, 'w', 's'),
    makeCircleSlice(size, size, 4.6, 4.6, 'w', 's'),
    makeCircleSlice(size, size, 3.9, 3.9, 'w', 's'),
    makeCircleSlice(size, size, 3.4, 3.4, 'w', 's'),
    makeCircleSlice(size, size, 3.5, 3.5, 'w', 's'),
    // Slice 6: cozy scarf
    makeCircleSlice(size, size, 3.2, 3.2, 'f', 'F'),
    // Slice 7: lower head
    makeCircleSlice(size, size, 2.8, 2.8, 'w', 's'),
    // Slice 8: mid head + carrot nose sticking right (+X)
    padGrid(
      [
        '.............',
        '.............',
        '.............',
        '.............',
        '....swws.....',
        '....wwwwk....',
        '....wwwwoo...',
        '....wwwwk....',
        '....swws.....',
        '.............',
        '.............',
        '.............',
        '.............',
      ],
      size,
      size
    ),
    // Slice 9: upper head
    makeCircleSlice(size, size, 2.5, 2.5, 'w', 's'),
    // Slice 10: hat brim
    makeCircleSlice(size, size, 3.1, 3.1, 'h', 'k'),
    // Slice 11: hat crown
    makeCircleSlice(size, size, 2.0, 2.0, 'h', 'k'),
  ];

  return {
    key: 'snowman',
    width: size,
    height: size,
    sliceStep: 1.0,
    slices,
    palette,
  };
}

function buildLanternPostStack(): SpriteStackDef {
  // 11x11, 14 slices
  const size = 11;
  const palette: Record<string, string> = {
    r: '#6c7380',
    w: '#5e402b',
    W: '#3d281a',
    i: '#2c303b',
    g: '#ffe18c', // warm lantern glass
    G: '#ffb84d',
    s: '#f0f7fc',
  };

  const slices: string[][] = [];
  slices.push(makeCircleSlice(size, size, 2.6, 2.6, 'r', 'W'));
  for (let z = 1; z <= 8; z++) {
    slices.push(makeCircleSlice(size, size, 1.2, 1.2, 'w', 'W'));
  }
  // Lantern base
  slices.push(makeCircleSlice(size, size, 2.2, 2.2, 'i', 'i'));
  // Glowing glass core (slices 10, 11)
  slices.push(
    padGrid(
      [
        '...........',
        '...........',
        '...........',
        '...i...i...',
        '....gGg....',
        '....GGG....',
        '....gGg....',
        '...i...i...',
        '...........',
        '...........',
        '...........',
      ],
      size,
      size
    )
  );
  slices.push(
    padGrid(
      [
        '...........',
        '...........',
        '...........',
        '...i...i...',
        '....ggg....',
        '....gGg....',
        '....ggg....',
        '...i...i...',
        '...........',
        '...........',
        '...........',
      ],
      size,
      size
    )
  );
  // Roof & snow cap
  slices.push(makeCircleSlice(size, size, 2.7, 2.7, 'i', 'i'));
  slices.push(makeCircleSlice(size, size, 1.8, 1.8, 's', 's'));

  return {
    key: 'lantern_post',
    width: size,
    height: size,
    sliceStep: 1.2,
    slices,
    palette,
  };
}

function buildBoulderStack(): SpriteStackDef {
  const size = 15;
  const palette: Record<string, string> = {
    r: '#86919e',
    R: '#5d6775',
    l: '#a5b0bd',
    s: '#eff6fc',
    S: '#d4e4f0',
  };

  const slices = [
    makeCircleSlice(size, size, 5.8, 4.6, 'R', 'R'),
    makeCircleSlice(size, size, 6.0, 4.8, 'r', 'R'),
    makeCircleSlice(size, size, 5.6, 4.5, 'r', 'R'),
    makeCircleSlice(size, size, 5.0, 4.1, 'l', 'r'),
    makeCircleSlice(size, size, 4.4, 3.6, 'l', 'r', -0.4, -0.3),
    makeCircleSlice(size, size, 3.7, 3.0, 'S', 'l', -0.5, -0.4),
    makeCircleSlice(size, size, 2.9, 2.3, 's', 'S', -0.6, -0.4),
    makeCircleSlice(size, size, 1.8, 1.5, 's', 's', -0.6, -0.4),
  ];

  return {
    key: 'boulder',
    width: size,
    height: size,
    sliceStep: 0.9,
    slices,
    palette,
  };
}

function buildBerryBushStack(): SpriteStackDef {
  const size = 13;
  const palette: Record<string, string> = {
    d: '#28473c',
    g: '#386352',
    l: '#4d7f68',
    b: '#d9454c', // bright winter holly berries
    s: '#eef6fc',
  };

  const slices: string[][] = [];
  const radii = [4.0, 4.6, 4.9, 4.6, 4.1, 3.4, 2.5, 1.5];
  const cx = 6;
  const cy = 6;
  for (let z = 0; z < 8; z++) {
    const r = radii[z];
    const rows: string[] = [];
    for (let y = 0; y < size; y++) {
      let row = '';
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= r) {
          if (z >= 6) {
            row += 's';
          } else if (z >= 3 && z <= 5 && ((x * 7 + y * 13 + z * 5) % 11 === 0)) {
            row += 'b';
          } else if (d > r * 0.72) {
            row += z >= 4 ? 'l' : 'd';
          } else {
            row += 'g';
          }
        } else {
          row += '.';
        }
      }
      rows.push(row);
    }
    slices.push(rows);
  }

  return {
    key: 'berry_bush',
    width: size,
    height: size,
    sliceStep: 0.85,
    slices,
    palette,
  };
}

function buildFirewoodStack(): SpriteStackDef {
  const w = 13;
  const h = 11;
  const palette: Record<string, string> = {
    w: '#7a5034',
    W: '#52331f',
    c: '#d9ba91',
    s: '#eef6fc',
  };

  const slices: string[][] = [];
  for (let z = 0; z < 8; z++) {
    const span = z < 3 ? 4 : z < 6 ? 3 : 2;
    const rows: string[] = [];
    for (let y = 0; y < h; y++) {
      let row = '';
      const dy = Math.abs(y - 5);
      for (let x = 0; x < w; x++) {
        if (x >= 2 && x <= 10 && dy <= span) {
          if (x === 2 || x === 10) {
            row += 'c';
          } else if (z === 7) {
            row += 's';
          } else {
            row += (y + z) % 2 === 0 ? 'w' : 'W';
          }
        } else {
          row += '.';
        }
      }
      rows.push(row);
    }
    slices.push(rows);
  }

  return {
    key: 'firewood',
    width: w,
    height: h,
    sliceStep: 0.8,
    slices,
    palette,
  };
}

function buildDockPostStack(): SpriteStackDef {
  const size = 9;
  const palette: Record<string, string> = {
    w: '#7a563b',
    W: '#543925',
    r: '#b89f7d',
    s: '#eef6fc',
  };
  const slices = [
    makeCircleSlice(size, size, 2.2, 2.2, 'W', 'W'),
    makeCircleSlice(size, size, 2.1, 2.1, 'w', 'W'),
    makeCircleSlice(size, size, 2.1, 2.1, 'w', 'W'),
    makeCircleSlice(size, size, 2.3, 2.3, 'r', 'W'),
    makeCircleSlice(size, size, 2.0, 2.0, 'w', 'W'),
    makeCircleSlice(size, size, 2.0, 2.0, 'w', 'W'),
    makeCircleSlice(size, size, 1.9, 1.9, 'w', 'W'),
    makeCircleSlice(size, size, 1.6, 1.6, 's', 's'),
  ];
  return {
    key: 'dock_post',
    width: size,
    height: size,
    sliceStep: 0.95,
    slices,
    palette,
  };
}

let cachedDefs: Record<string, SpriteStackDef> | null = null;

export function getAllSpriteStackDefs(): Record<string, SpriteStackDef> {
  if (cachedDefs) return cachedDefs;
  const list: SpriteStackDef[] = [
    buildCharacterStack('a', 0),
    buildCharacterStack('a', 1),
    buildCharacterStack('a', 2),
    buildCharacterStack('b', 0),
    buildCharacterStack('b', 1),
    buildCharacterStack('b', 2),
    buildPineTree(true),
    buildPineTree(false),
    buildTentStack(),
    buildSwingFrameStack(),
    buildCampfireRingStack(),
    buildLogBenchStack(),
    buildSnowmanStack(),
    buildLanternPostStack(),
    buildBoulderStack(),
    buildBerryBushStack(),
    buildFirewoodStack(),
    buildDockPostStack(),
  ];
  const map: Record<string, SpriteStackDef> = {};
  for (const def of list) {
    map[def.key] = def;
  }
  cachedDefs = map;
  return map;
}
