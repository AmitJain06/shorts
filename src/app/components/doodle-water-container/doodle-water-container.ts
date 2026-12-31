import { Component, computed, input } from '@angular/core';

export interface BestContainerSnapshot {
  left: number;
  right: number;
  height: number;
  area: number;
}

interface WallBarRender {
  index: number;
  height: number;
  x: number;
  topY: number;
  barHeight: number;
  role: 'bottleneck' | 'taller' | 'tie' | 'scan' | 'eliminated' | 'idle';
}

@Component({
  selector: 'app-doodle-water-container',
  imports: [],
  template: `
    <div class="water-viz-wrap" [class.dark]="theme() === 'dark'">
      <svg
        viewBox="0 0 460 256"
        class="water-svg"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Container With Most Water vertical lines and water tank"
      >
        <!-- Subtle horizontal grid guides -->
        @for (tick of yTicks; track tick) {
          <line
            x1="48"
            [attr.y1]="baseY - tick * unitPx"
            x2="432"
            [attr.y2]="baseY - tick * unitPx"
            class="grid-guide"
            stroke-dasharray="4 5"
          />
          <text
            x="38"
            [attr.y]="baseY - tick * unitPx + 4"
            text-anchor="end"
            class="axis-num"
          >{{ tick }}</text>
        }

        <!-- Ghost Best Record Frame (Dashed Golden Outline) -->
        @if (ghostRect(); as ghost) {
          <g class="ghost-best-group">
            <rect
              [attr.x]="ghost.x"
              [attr.y]="ghost.y"
              [attr.width]="ghost.width"
              [attr.height]="ghost.height"
              rx="3"
              class="ghost-best-rect"
            />
            <g [attr.transform]="'translate(' + (ghost.x + ghost.width - 4) + ', ' + (ghost.y - 7) + ')'">
              <rect x="-58" y="-12" width="62" height="16" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="1.6" />
              <text x="-27" y="-1" text-anchor="middle" class="ghost-best-label">BEST {{ ghost.area }}</text>
            </g>
          </g>
        }

        <!-- Animated Translucent Water Body & Sinusoidal Wave Crest -->
        @if (waterGeometry(); as wg) {
          <g class="water-body-group">
            <path
              [attr.d]="wg.fillPath"
              class="water-fill"
            />
            <path
              [attr.d]="wg.crestPath"
              fill="none"
              class="water-crest"
            />
            <!-- Shimmering horizontal doodle water ripples -->
            @for (r of wg.ripples; track r.y) {
              <line
                [attr.x1]="r.x1"
                [attr.y1]="r.y"
                [attr.x2]="r.x2"
                [attr.y2]="r.y"
                class="water-ripple"
              />
            }

            <!-- Center Area Stamp floating inside the filled tank -->
            @if (wg.showAreaBadge) {
              <g [attr.transform]="'translate(' + wg.centerX + ', ' + wg.centerY + ')'">
                <rect
                  x="-38"
                  y="-13"
                  width="76"
                  height="26"
                  rx="9"
                  class="area-pill-bg"
                />
                <text x="0" y="5" text-anchor="middle" class="area-pill-text">
                  Area = {{ wg.area }}
                </text>
              </g>
            }

            <!-- No-Slant Overflow Splash Droplets over the Shorter Wall -->
            @if (slantMode() === 'spill') {
              <g class="spill-group">
                @for (drop of wg.spillDrops; track $index) {
                  <ellipse
                    [attr.cx]="drop.cx"
                    [attr.cy]="drop.cy"
                    rx="3.4"
                    ry="4.8"
                    [attr.transform]="'rotate(' + drop.rot + ' ' + drop.cx + ' ' + drop.cy + ')'"
                    class="spill-drop"
                  />
                }
                <g [attr.transform]="'translate(' + wg.centerX + ', ' + (wg.spillTopY - 18) + ')'">
                  <rect x="-64" y="-12" width="128" height="22" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="2" />
                  <text x="0" y="3" text-anchor="middle" class="no-slant-text">NO SLANTING! SPILLS!</text>
                </g>
              </g>
            }
          </g>
        }

        <!-- Vertical Wall Lines (height[0..n-1]) -->
        @for (bar of bars(); track bar.index) {
          <g
            class="wall-group"
            [class]="'wall-group role-' + bar.role"
          >
            <!-- Pillar body -->
            <rect
              [attr.x]="bar.x - 4.5"
              [attr.y]="bar.topY"
              width="9"
              [attr.height]="bar.barHeight"
              rx="4.2"
              class="wall-pillar"
            />
            <!-- Height value label above pillar -->
            @if (bar.barHeight > 2) {
              <text
                [attr.x]="bar.x"
                [attr.y]="bar.topY - 6"
                text-anchor="middle"
                class="wall-val"
              >{{ bar.height }}</text>
            }

            <!-- Bottleneck 'LIMIT' callout pill on shorter active wall -->
            @if (showBrackets() && bar.role === 'bottleneck' && bar.topY > 36) {
              <g [attr.transform]="'translate(' + bar.x + ', ' + (bar.topY - 24) + ')'">
                <rect x="-22" y="-10" width="44" height="15" rx="6" fill="#e06558" stroke="#1e1e1e" stroke-width="1.5" />
                <text x="0" y="1" text-anchor="middle" class="limit-tag">LIMIT</text>
              </g>
            }

            <!-- X-axis index label -->
            <text
              [attr.x]="bar.x"
              [attr.y]="baseY + 16"
              text-anchor="middle"
              class="wall-idx"
            >{{ bar.index }}</text>
          </g>
        }

        <!-- Hand-drawn Y & X Axes -->
        <path
          d="M 48 18 L 48 210 L 434 210"
          fill="none"
          class="axis-line"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <!-- Axis arrowheads -->
        <path d="M 44 24 L 48 16 L 52 24" fill="none" class="axis-line" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M 428 206 L 436 210 L 428 214" fill="none" class="axis-line" stroke-linecap="round" stroke-linejoin="round" />

        <!-- Dimension Brackets: Width (R - L) & Bottleneck Height -->
        @if (showBrackets() && bracketInfo(); as br) {
          <g class="brackets-group">
            <!-- Horizontal width double-arrow below index numbers -->
            <line
              [attr.x1]="br.xL"
              y1="238"
              [attr.x2]="br.xR"
              y2="238"
              class="width-bracket-line"
            />
            <path
              [attr.d]="'M ' + (br.xL + 6) + ' 234 L ' + br.xL + ' 238 L ' + (br.xL + 6) + ' 242'"
              fill="none"
              class="width-bracket-line"
            />
            <path
              [attr.d]="'M ' + (br.xR - 6) + ' 234 L ' + br.xR + ' 238 L ' + (br.xR - 6) + ' 242'"
              fill="none"
              class="width-bracket-line"
            />
            <g [attr.transform]="'translate(' + ((br.xL + br.xR) / 2) + ', 238)'">
              <rect x="-42" y="-9" width="84" height="18" rx="7" class="width-pill-bg" />
              <text x="0" y="4" text-anchor="middle" class="width-pill-text">
                width = {{ br.width }}
              </text>
            </g>
          </g>
        }
      </svg>
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }

    .water-viz-wrap {
      width: 100%;
      background: rgba(255, 255, 255, 0.78);
      border: 2.2px solid #1e1e1e;
      border-radius: 16px;
      padding: 4px 6px 2px;
      box-sizing: border-box;
      box-shadow: 0 5px 0 rgba(30, 30, 30, 0.08);
    }

    .water-viz-wrap.dark {
      background: rgba(15, 23, 42, 0.86);
      border-color: rgba(248, 250, 252, 0.35);
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35);
    }

    .water-svg {
      width: 100%;
      height: auto;
      display: block;
      overflow: visible;
    }

    .grid-guide {
      stroke: rgba(100, 116, 139, 0.22);
      stroke-width: 1.1;
    }

    .axis-line {
      stroke: #1e1e1e;
      stroke-width: 2.6;
    }

    .dark .axis-line {
      stroke: #e2e8f0;
    }

    .axis-num,
    .wall-idx {
      font-family: Inter, system-ui, sans-serif;
      font-size: 10.5px;
      font-weight: 700;
      fill: #64748b;
    }

    .dark .axis-num,
    .dark .wall-idx {
      fill: #94a3b8;
    }

    .wall-pillar {
      fill: #cbd5e1;
      stroke: #1e1e1e;
      stroke-width: 2.2;
    }

    .dark .wall-pillar {
      fill: #475569;
      stroke: #f8fafc;
    }

    .wall-val {
      font-family: Inter, system-ui, sans-serif;
      font-size: 11.5px;
      font-weight: 800;
      fill: #334155;
    }

    .dark .wall-val {
      fill: #e2e8f0;
    }

    .role-bottleneck .wall-pillar {
      fill: #e06558;
      stroke-width: 2.5;
    }
    .role-bottleneck .wall-val {
      fill: #b91c1c;
      font-size: 13px;
    }
    .dark .role-bottleneck .wall-val {
      fill: #fca5a5;
    }

    .role-taller .wall-pillar {
      fill: #0284c7;
      stroke-width: 2.5;
    }
    .role-taller .wall-val {
      fill: #0369a1;
      font-size: 13px;
    }
    .dark .role-taller .wall-val {
      fill: #7dd3fc;
    }

    .role-tie .wall-pillar {
      fill: #f59e0b;
      stroke-width: 2.5;
    }

    .role-scan .wall-pillar {
      fill: #ef4444;
    }

    .role-eliminated {
      opacity: 0.28;
    }

    .limit-tag {
      font-family: Inter, system-ui, sans-serif;
      font-size: 9px;
      font-weight: 900;
      letter-spacing: 0.04em;
      fill: #ffffff;
    }

    .water-fill {
      fill: rgba(56, 189, 248, 0.36);
    }

    .water-crest {
      stroke: #0284c7;
      stroke-width: 2.5;
      stroke-linecap: round;
    }

    .dark .water-crest {
      stroke: #38bdf8;
    }

    .water-ripple {
      stroke: rgba(255, 255, 255, 0.65);
      stroke-width: 1.8;
      stroke-linecap: round;
    }

    .area-pill-bg {
      fill: #ffffff;
      stroke: #1e1e1e;
      stroke-width: 2;
    }

    .area-pill-text {
      font-family: Inter, system-ui, sans-serif;
      font-size: 12px;
      font-weight: 900;
      fill: #0f172a;
    }

    .spill-drop {
      fill: #38bdf8;
      stroke: #1e1e1e;
      stroke-width: 1.5;
    }

    .no-slant-text {
      font-family: Inter, system-ui, sans-serif;
      font-size: 10px;
      font-weight: 900;
      fill: #b91c1c;
    }

    .ghost-best-rect {
      fill: rgba(250, 204, 21, 0.08);
      stroke: #d97706;
      stroke-width: 2.2;
      stroke-dasharray: 6 4;
    }

    .ghost-best-label {
      font-family: Inter, system-ui, sans-serif;
      font-size: 9.5px;
      font-weight: 900;
      fill: #92400e;
    }

    .width-bracket-line {
      stroke: #0f172a;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .dark .width-bracket-line {
      stroke: #f8fafc;
    }

    .width-pill-bg {
      fill: #fef08a;
      stroke: #1e1e1e;
      stroke-width: 1.8;
    }

    .width-pill-text {
      font-family: Inter, system-ui, sans-serif;
      font-size: 10.5px;
      font-weight: 800;
      fill: #1e1e1e;
    }
  `,
})
export class DoodleWaterContainerComponent {
  readonly heights = input<readonly number[]>([1, 8, 6, 2, 5, 4, 8, 3, 7]);
  readonly barRevealProgress = input<number>(1);
  readonly leftIdx = input<number | null>(null);
  readonly rightIdx = input<number | null>(null);
  readonly waterFillProgress = input<number>(0);
  readonly wavePhase = input<number>(0);
  readonly slantMode = input<'none' | 'spill'>('none');
  readonly showBrackets = input<boolean>(false);
  readonly bestContainer = input<BestContainerSnapshot | null>(null);
  readonly eliminatedIndices = input<readonly number[]>([]);
  readonly scanPair = input<{ a: number; b: number } | null>(null);
  readonly theme = input<'paper' | 'dark'>('paper');

  protected readonly baseY = 210;
  protected readonly unitPx = 20.5;
  protected readonly yTicks = [2, 4, 6, 8] as const;

  private barX(index: number, count: number): number {
    if (count <= 1) return 240;
    const span = 336;
    return +(72 + (index * span) / (count - 1)).toFixed(2);
  }

  protected readonly bars = computed<WallBarRender[]>(() => {
    const arr = this.heights();
    const n = arr.length;
    const reveal = Math.max(0, Math.min(1, this.barRevealProgress()));
    const l = this.leftIdx();
    const r = this.rightIdx();
    const scan = this.scanPair();
    const elim = new Set(this.eliminatedIndices());

    const hasActivePair =
      l !== null && r !== null && l >= 0 && r < n && l < r;
    const hL = hasActivePair ? arr[l!] : 0;
    const hR = hasActivePair ? arr[r!] : 0;

    return arr.map((h, idx) => {
      // Stagger reveal slightly across indices 0..n-1
      const staggerStart = (idx / Math.max(1, n)) * 0.45;
      const localReveal =
        reveal >= 1
          ? 1
          : Math.max(0, Math.min(1, (reveal - staggerStart) / 0.55));
      const barHeight = +(h * this.unitPx * localReveal).toFixed(2);
      const topY = +(this.baseY - barHeight).toFixed(2);

      let role: WallBarRender['role'] = 'idle';
      if (scan && (idx === scan.a || idx === scan.b)) {
        role = 'scan';
      } else if (hasActivePair && (idx === l || idx === r)) {
        if (hL === hR) {
          role = 'tie';
        } else if ((idx === l && hL < hR) || (idx === r && hR < hL)) {
          role = 'bottleneck';
        } else {
          role = 'taller';
        }
      } else if (elim.has(idx)) {
        role = 'eliminated';
      }

      return {
        index: idx,
        height: h,
        x: this.barX(idx, n),
        topY,
        barHeight,
        role,
      };
    });
  });

  protected readonly ghostRect = computed(() => {
    const best = this.bestContainer();
    const arr = this.heights();
    const l = this.leftIdx();
    const r = this.rightIdx();
    if (!best || best.left >= best.right || best.right >= arr.length) {
      return null;
    }
    // Only show ghost outline when current pair differs from the best record pair
    if (l === best.left && r === best.right) {
      return null;
    }
    const x1 = this.barX(best.left, arr.length);
    const x2 = this.barX(best.right, arr.length);
    const heightPx = +(best.height * this.unitPx).toFixed(2);
    return {
      x: x1,
      y: +(this.baseY - heightPx).toFixed(2),
      width: +(x2 - x1).toFixed(2),
      height: heightPx,
      area: best.area,
    };
  });

  protected readonly bracketInfo = computed(() => {
    const arr = this.heights();
    const l = this.leftIdx();
    const r = this.rightIdx();
    if (l === null || r === null || l < 0 || r >= arr.length || l >= r) {
      return null;
    }
    return {
      xL: this.barX(l, arr.length),
      xR: this.barX(r, arr.length),
      width: r - l,
    };
  });

  protected readonly waterGeometry = computed(() => {
    const arr = this.heights();
    const l = this.leftIdx();
    const r = this.rightIdx();
    const fill = Math.max(0, Math.min(1, this.waterFillProgress()));
    if (
      l === null ||
      r === null ||
      l < 0 ||
      r >= arr.length ||
      l >= r ||
      fill <= 0.01
    ) {
      return null;
    }

    const xL = this.barX(l, arr.length);
    const xR = this.barX(r, arr.length);
    const hL = arr[l];
    const hR = arr[r];
    const limitH = Math.min(hL, hR);
    const area = (r - l) * limitH;
    const waterHeightPx = limitH * this.unitPx * fill;
    const flatTopY = this.baseY - waterHeightPx;

    const isSpill = this.slantMode() === 'spill';
    const leftShorter = hL <= hR;
    // During spill demo, tilt water up toward the taller wall so it overflows the shorter wall
    const slantLift = isSpill ? 15 : 0;

    const steps = 18;
    const phase = this.wavePhase();
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = xL + (xR - xL) * t;
      const tiltOffset = isSpill
        ? leftShorter
          ? -slantLift * t
          : -slantLift * (1 - t)
        : 0;
      const wave = 2.6 * Math.sin(t * Math.PI * 3 + phase);
      const y = flatTopY + tiltOffset + wave;
      pts.push({ x: +x.toFixed(2), y: +y.toFixed(2) });
    }

    const crestSegments = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
      .join(' ');
    const fillPath = `${crestSegments} L ${xR} ${this.baseY} L ${xL} ${this.baseY} Z`;

    const spanW = xR - xL;
    const ripples: { x1: number; x2: number; y: number }[] = [];
    if (waterHeightPx > 26 && spanW > 46) {
      const drift = 6 * Math.sin(phase * 0.7);
      ripples.push({
        x1: +(xL + spanW * 0.18 + drift).toFixed(1),
        x2: +(xL + spanW * 0.44 + drift).toFixed(1),
        y: +(flatTopY + waterHeightPx * 0.35).toFixed(1),
      });
      ripples.push({
        x1: +(xL + spanW * 0.54 - drift).toFixed(1),
        x2: +(xL + spanW * 0.82 - drift).toFixed(1),
        y: +(flatTopY + waterHeightPx * 0.68).toFixed(1),
      });
    }

    // Spill droplets cascading outside the shorter wall
    const spillAnchorX = leftShorter ? xL - 9 : xR + 9;
    const spillDir = leftShorter ? -1 : 1;
    const spillDrops = [0, 0.33, 0.66].map((offset) => {
      const p = (((phase / (Math.PI * 2)) + offset) % 1 + 1) % 1;
      return {
        cx: +(spillAnchorX + spillDir * (4 + 14 * p)).toFixed(1),
        cy: +(flatTopY + 26 * p * p).toFixed(1),
        rot: +(spillDir * 24).toFixed(0),
      };
    });

    return {
      fillPath,
      crestPath: crestSegments,
      ripples,
      area,
      showAreaBadge: fill > 0.72 && spanW >= 68 && waterHeightPx >= 18 && !isSpill,
      centerX: +((xL + xR) / 2).toFixed(1),
      centerY: +(this.baseY - Math.max(22, waterHeightPx * 0.5)).toFixed(1),
      spillDrops,
      spillTopY: +(flatTopY - slantLift).toFixed(1),
    };
  });
}
