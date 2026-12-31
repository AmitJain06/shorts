import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-doodle-array-strip',
  imports: [],
  template: `
    <div class="array-strip-card" [class.dark]="theme() === 'dark'">
      <div class="array-row">
        <span class="arr-name">height</span>
        <div class="cells-grid" [style.--cell-count]="heights().length">
          @for (val of heights(); track $index; let idx = $index) {
            <div
              class="arr-cell"
              [class.is-left]="idx === leftIdx()"
              [class.is-right]="idx === rightIdx()"
              [class.is-eliminated]="eliminatedSet().has(idx)"
            >
              <span class="cell-val">{{ val }}</span>
              <span class="cell-idx">{{ idx }}</span>

              @if (idx === leftIdx() && idx === rightIdx()) {
                <span class="ptr-badge ptr-meet">L=R</span>
              } @else if (idx === leftIdx()) {
                <span class="ptr-badge ptr-left">L={{ idx }}</span>
              } @else if (idx === rightIdx()) {
                <span class="ptr-badge ptr-right">R={{ idx }}</span>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }

    .array-strip-card {
      background: rgba(255, 255, 255, 0.85);
      border: 2px solid #1e1e1e;
      border-radius: 13px;
      padding: 5px 8px 18px;
      box-sizing: border-box;
    }

    .array-strip-card.dark {
      background: rgba(15, 23, 42, 0.85);
      border-color: rgba(248, 250, 252, 0.3);
    }

    .array-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .arr-name {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.68rem;
      font-weight: 800;
      color: #475569;
      flex-shrink: 0;
    }

    .dark .arr-name {
      color: #94a3b8;
    }

    .cells-grid {
      flex: 1;
      display: grid;
      grid-template-columns: repeat(var(--cell-count, 9), minmax(0, 1fr));
      gap: 3px;
    }

    .arr-cell {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 3px 2px;
      border-radius: 7px;
      border: 1.7px solid #1e1e1e;
      background: #fdfbf7;
    }

    .dark .arr-cell {
      background: #1e293b;
      border-color: #64748b;
    }

    .arr-cell.is-left {
      background: #ffe4e6;
      border-color: #e06558;
      border-width: 2.2px;
    }

    .dark .arr-cell.is-left {
      background: rgba(224, 101, 88, 0.26);
      border-color: #fb7185;
    }

    .arr-cell.is-right {
      background: #e0f2fe;
      border-color: #0284c7;
      border-width: 2.2px;
    }

    .dark .arr-cell.is-right {
      background: rgba(2, 132, 199, 0.28);
      border-color: #38bdf8;
    }

    .arr-cell.is-eliminated {
      opacity: 0.35;
      text-decoration: line-through;
    }

    .cell-val {
      font-family: Inter, system-ui, sans-serif;
      font-size: 0.78rem;
      font-weight: 800;
      line-height: 1.1;
      color: #0f172a;
    }

    .dark .cell-val {
      color: #f8fafc;
    }

    .cell-idx {
      font-size: 0.56rem;
      font-weight: 700;
      color: #64748b;
      line-height: 1;
    }

    .ptr-badge {
      position: absolute;
      bottom: -15px;
      left: 50%;
      transform: translateX(-50%);
      padding: 1px 5px;
      border-radius: 999px;
      font-size: 0.56rem;
      font-weight: 900;
      color: #ffffff;
      border: 1.4px solid #1e1e1e;
      white-space: nowrap;
      z-index: 2;
    }

    .ptr-left {
      background: #e06558;
    }

    .ptr-right {
      background: #0284c7;
    }

    .ptr-meet {
      background: #8b5cf6;
    }
  `,
})
export class DoodleArrayStripComponent {
  readonly heights = input<readonly number[]>([1, 8, 6, 2, 5, 4, 8, 3, 7]);
  readonly leftIdx = input<number | null>(null);
  readonly rightIdx = input<number | null>(null);
  readonly eliminatedIndices = input<readonly number[]>([]);
  readonly theme = input<'paper' | 'dark'>('paper');

  protected readonly eliminatedSet = computed(
    () => new Set(this.eliminatedIndices()),
  );
}
