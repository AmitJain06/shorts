import { Component, computed, input, signal } from '@angular/core';

interface CodeLine {
  num: number;
  text: string;
}

const PYTHON_LINES: readonly CodeLine[] = [
  { num: 1, text: 'def maxArea(h: list[int]) -> int:' },
  { num: 2, text: '    l, r, best = 0, len(h) - 1, 0' },
  { num: 3, text: '    while l < r:' },
  { num: 4, text: '        area = (r - l) * min(h[l], h[r])' },
  { num: 5, text: '        best = max(best, area)' },
  { num: 6, text: '        if h[l] <= h[r]:' },
  { num: 7, text: '            l += 1  # drop shorter L' },
  { num: 8, text: '        else:' },
  { num: 9, text: '            r -= 1  # drop shorter R' },
  { num: 10, text: '    return best' },
];

const TS_LINES: readonly CodeLine[] = [
  { num: 1, text: 'function maxArea(h: number[]): number {' },
  { num: 2, text: '  let l = 0, r = h.length - 1, best = 0;' },
  { num: 3, text: '  while (l < r) {' },
  { num: 4, text: '    const area = (r - l) * Math.min(h[l], h[r]);' },
  { num: 5, text: '    best = Math.max(best, area);' },
  { num: 6, text: '    if (h[l] <= h[r]) {' },
  { num: 7, text: '      l++; // drop shorter L' },
  { num: 8, text: '    } else {' },
  { num: 9, text: '      r--; // drop shorter R' },
  { num: 10, text: '    } } return best; }' },
];

@Component({
  selector: 'app-doodle-code-card',
  imports: [],
  template: `
    <div class="code-card">
      <div class="code-header">
        <div class="dots">
          <span class="dot red"></span>
          <span class="dot yellow"></span>
          <span class="dot green"></span>
          <span class="card-title">Optimal Two-Pointer Solution</span>
        </div>

        <div class="lang-switch">
          <button
            type="button"
            class="lang-btn"
            [class.active]="lang() === 'py'"
            (click)="lang.set('py')"
          >Py</button>
          <button
            type="button"
            class="lang-btn"
            [class.active]="lang() === 'ts'"
            (click)="lang.set('ts')"
          >TS</button>
        </div>
      </div>

      <div class="code-lines">
        @for (line of lines(); track line.num) {
          <div
            class="code-row"
            [class.highlighted]="activeSet().has(line.num)"
          >
            <span class="ln">{{ line.num }}</span>
            <pre class="code-txt">{{ line.text }}</pre>
          </div>
        }
      </div>

      <div class="complexity-footer">
        <span class="comp-badge time-badge">Time: O(n) &bull; Single Pass</span>
        <span class="comp-badge space-badge">Space: O(1) &bull; 2 Pointers</span>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }

    .code-card {
      background: #0f172a;
      border: 2.4px solid #1e1e1e;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 6px 0 rgba(15, 23, 42, 0.18);
      color: #f8fafc;
    }

    .code-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 10px;
      background: #1e293b;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .dots {
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }
    .dot.red { background: #fb7185; }
    .dot.yellow { background: #facc15; }
    .dot.green { background: #4ade80; }

    .card-title {
      margin-left: 4px;
      font-size: 0.66rem;
      font-weight: 700;
      color: #cbd5e1;
    }

    .lang-switch {
      display: flex;
      gap: 3px;
    }

    .lang-btn {
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: transparent;
      color: #94a3b8;
      font-size: 0.6rem;
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 6px;
      cursor: pointer;

      &.active {
        background: #38bdf8;
        color: #0f172a;
        border-color: #38bdf8;
      }
    }

    .code-lines {
      padding: 6px 0;
    }

    .code-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 1.5px 10px;
      border-left: 3px solid transparent;
    }

    .code-row.highlighted {
      background: rgba(250, 204, 21, 0.18);
      border-left-color: #facc15;
    }

    .ln {
      width: 15px;
      text-align: right;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.62rem;
      color: #64748b;
      flex-shrink: 0;
    }

    .code-txt {
      margin: 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.68rem;
      line-height: 1.32;
      color: #e2e8f0;
      white-space: pre;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .code-row.highlighted .code-txt {
      color: #fef08a;
      font-weight: 700;
    }

    .complexity-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 6px 10px;
      background: #1e293b;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }

    .comp-badge {
      font-size: 0.64rem;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
    }

    .time-badge {
      background: rgba(74, 222, 128, 0.18);
      color: #86efac;
      border: 1px solid rgba(74, 222, 128, 0.4);
    }

    .space-badge {
      background: rgba(56, 189, 248, 0.18);
      color: #7dd3fc;
      border: 1px solid rgba(56, 189, 248, 0.4);
    }
  `,
})
export class DoodleCodeCardComponent {
  readonly activeLines = input<readonly number[]>([3, 4, 5]);

  protected readonly lang = signal<'py' | 'ts'>('py');

  protected readonly lines = computed(() =>
    this.lang() === 'py' ? PYTHON_LINES : TS_LINES,
  );

  protected readonly activeSet = computed(() => new Set(this.activeLines()));
}
