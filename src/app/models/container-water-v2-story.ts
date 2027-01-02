import { ScoreboardData } from '../components/doodle-formula-board/doodle-formula-board';
import { BestContainerSnapshot } from '../components/doodle-water-container/doodle-water-container';
import {
  CONTAINER_HEIGHTS,
  EvaluatedContainerShortState,
  STORY_FPS,
  STORY_TOTAL_DURATION_SEC,
  StoryActMeta,
  StoryBeat,
} from './container-water-story';
import { DoodleVideoScript, evaluateVideoAtTimeMs } from './doodle-script';

export const STORY_V2_ACTS: readonly StoryActMeta[] = [
  {
    id: 'v2-act-1-hook',
    index: 0,
    badge: 'ACT 1 • HOOK',
    title: 'Google Interview Hook & Problem',
    startSec: 0,
    endSec: 15,
    accent: '#0284c7',
  },
  {
    id: 'v2-act-2-rule',
    index: 1,
    badge: 'ACT 2 • FORMULA',
    title: 'Overflow Physics & Area Formula',
    startSec: 15,
    endSec: 35,
    accent: '#e06558',
  },
  {
    id: 'v2-act-3-brute',
    index: 2,
    badge: 'ACT 3 • O(n²) TRAP',
    title: 'Brute Force & TLE Crash',
    startSec: 35,
    endSec: 52,
    accent: '#dc2626',
  },
  {
    id: 'v2-act-4-aha',
    index: 3,
    badge: 'ACT 4 • AHA! PROOF',
    title: 'Why Shorter Wall Must Move',
    startSec: 52,
    endSec: 78,
    accent: '#eab308',
  },
  {
    id: 'v2-act-5-dryrun',
    index: 4,
    badge: 'ACT 5 • DRY RUN',
    title: 'Step-by-Step Two-Pointer Trace',
    startSec: 78,
    endSec: 103.5,
    accent: '#10b981',
  },
  {
    id: 'v2-act-6-outro',
    index: 5,
    badge: 'ACT 6 • CODE O(n)',
    title: 'Clean Code, O(n) Time & Subscribe',
    startSec: 103.5,
    endSec: 115,
    accent: '#8b5cf6',
  },
];

const BEST_49: BestContainerSnapshot = {
  left: 1,
  right: 8,
  height: 7,
  area: 49,
};

function makeScore(
  l: number,
  r: number,
  maxArea: number,
  isNewRecord: boolean,
  decisionHint: string,
): ScoreboardData {
  const hL = CONTAINER_HEIGHTS[l];
  const hR = CONTAINER_HEIGHTS[r];
  const width = r - l;
  const minHeight = Math.min(hL, hR);
  return {
    leftIdx: l,
    rightIdx: r,
    leftHeight: hL,
    rightHeight: hR,
    width,
    minHeight,
    currentArea: width * minHeight,
    maxArea,
    isNewRecord,
    decisionHint,
  };
}

export const STORY_V2_BEATS: readonly StoryBeat[] = [
  // --- ACT 1: THE HOOK (0.0s - 15.0s) ---
  {
    id: 'b1-enter',
    startSec: 0,
    endSec: 5.6,
    stepTag: 'GOOGLE • AMAZON • META INTERVIEW',
    narration:
      'Can you solve LeetCode 11? Agar nahi, toh Google interview ke liye ready nahi ho!',
    captions: [
      { text: 'Can you solve ' },
      { text: 'LeetCode 11? ', tone: 'gold' },
      { text: 'Google interview ', tone: 'coral' },
      { text: 'ke liye ready ho?' },
    ],
    upperView: 'board',
    boardMode: 'hook',
    leftIdx: null,
    rightIdx: null,
    fillTarget: 0,
  },
  {
    id: 'b1-setup',
    startSec: 5.6,
    endSec: 15.0,
    stepTag: 'CONTAINER WITH MOST WATER',
    narration:
      'Humein ek array diya gaya hai heights ka, aur humein most water hold karne wala container dhoondna hai.',
    captions: [
      { text: 'Heights array mein ' },
      { text: 'MOST water ', tone: 'blue' },
      { text: 'hold karne wala ' },
      { text: 'container ', tone: 'gold' },
      { text: 'dhoondna hai!' },
    ],
    upperView: 'board',
    boardMode: 'hook',
    leftIdx: 1,
    rightIdx: 6,
    fillTarget: 0.9,
  },

  // --- ACT 2: RULE & FORMULA (15.0s - 35.0s) ---
  {
    id: 'b2-rule',
    startSec: 15.0,
    endSec: 21.1,
    stepTag: 'AREA = WIDTH × HEIGHT',
    narration:
      'Rule simple hai: Area depend karta hai width aur height par.',
    captions: [
      { text: 'Rule simple hai: ' },
      { text: 'Area ', tone: 'gold' },
      { text: 'depend karta hai ' },
      { text: 'width × height ', tone: 'blue' },
      { text: 'par.' },
    ],
    upperView: 'board',
    boardMode: 'formula',
    leftIdx: 0,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
  },
  {
    id: 'b2-overflow',
    startSec: 21.1,
    endSec: 27.6,
    stepTag: 'MINIMUM WALL LIMIT',
    narration:
      'Lekin height decide hogi minimum wall se, kyunki water overflow ho jayega!',
    captions: [
      { text: 'Height decide hogi ' },
      { text: 'minimum wall ', tone: 'coral' },
      { text: 'se — warna water ' },
      { text: 'overflow!', tone: 'blue' },
    ],
    upperView: 'board',
    boardMode: 'formula',
    leftIdx: 1,
    rightIdx: 8,
    fillTarget: 1,
    slantMode: 'spill',
    showBrackets: false,
  },
  {
    id: 'b2-formula',
    startSec: 27.6,
    endSec: 35.0,
    stepTag: 'THE EXACT FORMULA',
    narration:
      'Toh formula hua: minimum of height L and R, multiplied by width.',
    captions: [
      { text: 'Area = ' },
      { text: 'min(height[L], height[R]) ', tone: 'coral' },
      { text: '× ' },
      { text: '(R − L)', tone: 'gold' },
    ],
    upperView: 'board',
    boardMode: 'formula',
    leftIdx: 1,
    rightIdx: 8,
    fillTarget: 1,
    slantMode: 'none',
    showBrackets: true,
  },

  // --- ACT 3: BRUTE FORCE TRAP (35.0s - 52.0s) ---
  {
    id: 'b3-brute',
    startSec: 35.0,
    endSec: 41.1,
    stepTag: 'BRUTE FORCE • ALL PAIRS',
    narration:
      'Ab brute force try karte hain. Saare possible pairs check karo!',
    captions: [
      { text: 'Try ' },
      { text: 'Brute Force: ', tone: 'coral' },
      { text: 'saare possible pairs check karo!' },
    ],
    upperView: 'board',
    boardMode: 'brute',
    leftIdx: null,
    rightIdx: null,
    fillTarget: 0,
  },
  {
    id: 'b3-tle',
    startSec: 41.1,
    endSec: 48.6,
    stepTag: 'O(n²) = TIME LIMIT EXCEEDED',
    narration:
      'Lekin iska time complexity hai O(n squared). Agar array bada hua, toh seedha TLE!',
    captions: [
      { text: 'Time Complexity = ' },
      { text: 'O(n²)! ', tone: 'coral' },
      { text: 'Array bada hua toh seedha ' },
      { text: 'TLE!', tone: 'gold' },
    ],
    upperView: 'board',
    boardMode: 'brute',
    leftIdx: null,
    rightIdx: null,
    fillTarget: 0,
  },
  {
    id: 'b3-fail',
    startSec: 48.6,
    endSec: 52.0,
    stepTag: 'APPROACH FAILED',
    narration: 'Oh no! Yeh approach fail ho gayi.',
    captions: [
      { text: 'Oh no! ', tone: 'coral' },
      { text: 'Brute Force approach FAIL!' },
    ],
    upperView: 'board',
    boardMode: 'brute',
    leftIdx: null,
    rightIdx: null,
    fillTarget: 0,
  },

  // --- ACT 4: AHA! INSIGHT & PROOF (52.0s - 78.0s) ---
  {
    id: 'b4-aha',
    startSec: 52.0,
    endSec: 58.1,
    stepTag: 'AHA! TWO POINTERS TRICK',
    narration: 'Wait! Ek optimal trick hai. Two Pointers approach!',
    captions: [
      { text: 'Wait! Optimal trick: ' },
      { text: 'Two Pointers Approach!', tone: 'green' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 0,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
    scoreboard: makeScore(0, 8, 8, true, 'Two Pointers: L=0, R=8'),
  },
  {
    id: 'b4-pointers',
    startSec: 58.1,
    endSec: 65.1,
    stepTag: 'WHICH POINTER MOVES?',
    narration:
      'Ek pointer left end par, aur ek right end par. Ab socho, kise move karein?',
    captions: [
      { text: 'L at left end (0), R at right end (8). ' },
      { text: 'Kise move karein?', tone: 'gold' },
    ],
    upperView: 'board',
    boardMode: 'proof',
    leftIdx: 0,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
  },
  {
    id: 'b4-proof',
    startSec: 65.1,
    endSec: 73.1,
    stepTag: 'VISUAL PROOF',
    narration:
      'Agar hum taller wall move karenge, toh width toh kam hogi hi, lekin height ab bhi shorter wall se limited rahegi.',
    captions: [
      { text: 'Move taller wall → ' },
      { text: 'width shrinks ', tone: 'coral' },
      { text: '& height still trapped by ' },
      { text: 'shorter wall!', tone: 'coral' },
    ],
    upperView: 'board',
    boardMode: 'proof',
    leftIdx: 0,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
  },
  {
    id: 'b4-insight',
    startSec: 73.1,
    endSec: 78.0,
    stepTag: 'GOLDEN RULE',
    narration:
      'Isliye, hamesha shorter wall ko move karo to find a better height!',
    captions: [
      { text: 'Always move the ' },
      { text: 'SHORTER wall ', tone: 'green' },
      { text: 'to find a taller height!', tone: 'gold' },
    ],
    upperView: 'board',
    boardMode: 'proof',
    leftIdx: 0,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
  },

  // --- ACT 5: STEP-BY-STEP DRY RUN (78.0s - 103.5s) ---
  {
    id: 'b5-dryrun-1',
    startSec: 78.0,
    endSec: 87.1,
    stepTag: 'DRY RUN • START L=0, R=8',
    narration:
      'Chalo dry run karte hain. L is at 0, R is at end. Area calculate karo aur record update karo.',
    captions: [
      { text: 'L=0 (h=1), R=8 (h=7) → ' },
      { text: 'Area = 8. ', tone: 'blue' },
      { text: 'Move shorter L → 1!', tone: 'gold' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 0,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
    scoreboard: makeScore(0, 8, 8, true, 'h[0]=1 < h[8]=7 → Move L → 1'),
    showBuddy: true,
  },
  {
    id: 'b5-dryrun-2',
    startSec: 87.1,
    endSec: 95.1,
    stepTag: 'NEW MAX RECORD = 49!',
    narration:
      'Ab shorter wall move karo. Naya area check karo. Kya yeh previous record se bada hai?',
    captions: [
      { text: 'L=1 (h=8), R=8 (h=7) → ' },
      { text: '7 × 7 = 49! ', tone: 'gold' },
      { text: 'New MAX Record!', tone: 'green' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 1,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
    bestContainer: BEST_49,
    eliminatedIndices: [0],
    scoreboard: makeScore(1, 8, 49, true, '7 × 7 = 49 > 8! Move shorter R ←'),
    showBuddy: true,
  },
  {
    id: 'b5-dryrun-3',
    startSec: 95.1,
    endSec: 101.1,
    stepTag: 'SHRINKING UNTIL POINTERS MEET',
    narration:
      'Bas aise hi karte raho jab tak dono pointers meet na kar jayein.',
    captions: [
      { text: 'Keep moving shorter pointer inward until ' },
      { text: 'L meets R!', tone: 'blue' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 1,
    rightIdx: 7,
    fillTarget: 1,
    showBrackets: true,
    bestContainer: BEST_49,
    eliminatedIndices: [0, 8],
    scoreboard: makeScore(1, 7, 49, false, 'Sweep inward until L == R'),
    showBuddy: true,
  },
  {
    id: 'b5-result',
    startSec: 101.1,
    endSec: 103.5,
    stepTag: 'WINNER • MAX = 49',
    narration: 'And boom! Humein maximum area mil gaya.',
    captions: [
      { text: 'BOOM! ', tone: 'gold' },
      { text: 'Maximum Water Area = 49!', tone: 'green' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 1,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
    bestContainer: BEST_49,
    eliminatedIndices: [0, 2, 3, 4, 5, 7],
    scoreboard: makeScore(1, 8, 49, true, 'Done! Maximum Area = 49'),
    showBuddy: true,
  },

  // --- ACT 6: CLEAN CODE & OUTRO (103.5s - 115.0s) ---
  {
    id: 'b6-complexity',
    startSec: 103.5,
    endSec: 110.1,
    stepTag: 'O(n) TIME • O(1) SPACE',
    narration:
      'Iska time complexity hai O(n) aur space complexity hai O(1). Super efficient!',
    captions: [
      { text: 'Time: O(n) ', tone: 'green' },
      { text: '• ' },
      { text: 'Space: O(1) ', tone: 'blue' },
      { text: '— Super efficient!' },
    ],
    upperView: 'code',
    boardMode: 'scoreboard',
    codeLines: [3, 4, 5, 6, 7, 8, 9],
    leftIdx: 1,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
  },
  {
    id: 'b6-outro',
    startSec: 110.1,
    endSec: 115.0,
    stepTag: 'LIKE & SUBSCRIBE!',
    narration:
      'Agar video helpful tha, toh like karo aur subscribe karo for more DSA tricks!',
    captions: [
      { text: 'Like & Subscribe ', tone: 'gold' },
      { text: 'for more ' },
      { text: 'Doodle DSA tricks!', tone: 'coral' },
    ],
    upperView: 'code',
    boardMode: 'scoreboard',
    codeLines: [10],
    leftIdx: 1,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
  },
];

/**
 * Character choreography matching the Story V2 blueprint props, emotions, and head effects.
 */
export const NARRATOR_V2_SCRIPT: DoodleVideoScript = {
  version: 2,
  fps: STORY_FPS,
  stage: { aspectRatio: '9:16', background: 'stage' },
  character: { emblem: 'heart', strokeScale: 1 },
  scenes: [
    // Act 1 (0 - 15s): Enter quickly -> point at viewer (excited, question), then pointer-wand at bars
    {
      id: 'v2-act1-hook',
      duration: 15,
      start: {
        x: 16,
        y: 88,
        scale: 0.94,
        facing: 'right',
        action: { type: 'run', cadence: 1.1, intensity: 0.85 },
        expression: 'excited',
        headEffect: 'question',
        propR: 'none',
      },
      keyframes: [
        { at: 1.4, x: 46, easing: 'easeOut' },
        {
          at: 1.6,
          action: 'idle',
          pose: 'presenting',
          handR: 'point',
          expression: 'excited',
          headEffect: 'question',
          speech: 'LeetCode 11?',
        },
        {
          at: 5.7,
          pose: 'pointingHigh',
          expression: 'smiling',
          headEffect: 'none',
          propR: 'pointer-wand',
          look: { x: 0.2, y: -0.5 },
          speech: 'Max container!',
        },
      ],
    },

    // Act 2 (15 - 35s, dur 20s): sign-L & sign-R (curious) -> ruler-tape & level-gauge (happy)
    {
      id: 'v2-act2-rule',
      duration: 20,
      start: {
        x: 48,
        y: 88,
        scale: 0.92,
        facing: 'right',
        action: 'idle',
        pose: 'holdingBoth',
        expression: 'happy',
        propL: 'sign-L',
        propR: 'sign-R',
        headEffect: 'question',
        speech: 'Width × Height',
      },
      keyframes: [
        {
          at: 6.2,
          expression: 'surprised',
          headEffect: 'exclamation',
          propL: 'water-bucket-spill',
          propR: 'level-gauge',
          speech: 'Overflow!',
        },
        {
          at: 10.3,
          pose: 'holdingBoth',
          expression: 'smiling',
          headEffect: 'none',
          propL: 'level-gauge',
          propR: 'ruler-tape',
          speech: 'min(L, R) × width',
        },
      ],
    },

    // Act 3 (35 - 52s, dur 17s): Frantic stopwatch + sweat -> TLE crying
    {
      id: 'v2-act3-brute',
      duration: 17,
      start: {
        x: 48,
        y: 88,
        scale: 0.94,
        facing: 'right',
        action: { type: 'run', cadence: 1.2, intensity: 0.7 },
        expression: 'surprised',
        propR: 'stopwatch',
        headEffect: 'sweat',
        speech: 'Check all pairs!',
      },
      keyframes: [
        { at: 3.5, x: 32, easing: 'easeInOut' },
        { at: 7.5, x: 64, facing: 'left', easing: 'easeInOut' },
        {
          at: 8.3,
          x: 50,
          facing: 'right',
          action: { type: 'sob', cadence: 1.15, intensity: 1.0 },
          pose: 'grief',
          expression: 'crying',
          propL: 'placard',
          propText: 'TLE! O(n²)',
          propR: 'none',
          headEffect: 'none',
          speech: 'TLE Fail!',
        },
      ],
    },

    // Act 4 (52 - 78s, dur 26s): magnifying-glass + lightbulb -> sign-L/sign-R + sparkles
    {
      id: 'v2-act4-aha',
      duration: 26,
      start: {
        x: 50,
        y: 88,
        scale: 0.95,
        facing: 'right',
        action: 'jump',
        expression: 'excited',
        propR: 'magnifying-glass',
        headEffect: 'lightbulb',
        speech: 'Two Pointers!',
      },
      keyframes: [
        {
          at: 2.0,
          action: 'idle',
          pose: 'presenting',
          expression: 'happy',
          propR: 'magnifying-glass',
          headEffect: 'lightbulb',
          speech: 'Kise move karein?',
        },
        {
          at: 11.8,
          pose: 'holdingBoth',
          expression: 'winking',
          propL: 'sign-L',
          propR: 'sign-R',
          headEffect: 'sparkles',
          speech: 'Move shorter wall!',
        },
      ],
    },

    // Act 5 (78 - 103.5s, dur 25.5s): Walk L pointer inward, gold glow sparkles at 49, meet in middle
    {
      id: 'v2-act5-dryrun',
      duration: 25.5,
      start: {
        x: 19,
        y: 88,
        scale: 0.88,
        facing: 'right',
        action: 'idle',
        pose: 'presenting',
        expression: 'smiling',
        propR: 'sign-L',
        headEffect: 'none',
        speech: 'L=0 → Area 8',
      },
      keyframes: [
        { at: 7.8, action: 'walk', speech: '' },
        { at: 9.2, x: 28, easing: 'easeInOut' },
        {
          at: 9.4,
          action: 'cheer',
          expression: 'excited',
          propL: 'sign-L',
          propR: 'pointer-wand',
          headEffect: 'sparkles',
          speech: 'MAX = 49!',
        },
        {
          at: 17.2,
          action: 'walk',
          expression: 'smiling',
          propL: 'none',
          propR: 'sign-L',
          headEffect: 'none',
          speech: 'Move inward...',
        },
        { at: 22.8, x: 56, easing: 'easeInOut' },
        {
          at: 23.1,
          action: 'cheer',
          expression: 'excited',
          propR: 'none',
          headEffect: 'sparkles',
          speech: 'Boom! 49!',
        },
      ],
    },

    // Act 6 (103.5 - 115s, dur 11.5s): placard O(n) -> trophy + wave + sparkles
    {
      id: 'v2-act6-outro',
      duration: 11.5,
      start: {
        x: 50,
        y: 89,
        scale: 0.92,
        facing: 'right',
        action: 'idle',
        pose: 'presenting',
        expression: 'winking',
        propR: 'placard',
        propText: 'O(n) • O(1)',
        headEffect: 'none',
        speech: 'O(n) Time!',
      },
      keyframes: [
        {
          at: 6.6,
          action: 'wave',
          expression: 'excited',
          propL: 'trophy',
          propR: 'none',
          headEffect: 'sparkles',
          speech: 'Subscribe!',
        },
      ],
    },
  ],
};

export const BUDDY_V2_SCRIPT: DoodleVideoScript = {
  version: 2,
  fps: STORY_FPS,
  stage: { aspectRatio: '9:16', background: 'stage' },
  character: {
    emblem: 'star',
    strokeScale: 1,
    colors: {
      colorBase: '#f8fafc',
      colorShade: '#bae6fd',
      colorBlush: '#fda4af',
      colorEmblem: '#0284c7',
      strokeColor: '#1e1e1e',
    },
  },
  scenes: [
    {
      id: 'v2-buddy-wait',
      duration: 78,
      start: { x: 85, y: 88, scale: 0.86, facing: 'left', action: 'idle' },
    },
    {
      id: 'v2-buddy-dryrun',
      duration: 25.5,
      start: {
        x: 84,
        y: 88,
        scale: 0.86,
        facing: 'left',
        action: 'idle',
        pose: 'presenting',
        expression: 'happy',
        propR: 'sign-R',
        speech: 'R=8',
      },
      keyframes: [
        {
          at: 9.4,
          action: 'cheer',
          expression: 'excited',
          headEffect: 'sparkles',
          speech: '7×7 = 49!',
        },
        {
          at: 17.2,
          action: 'walk',
          expression: 'smiling',
          headEffect: 'none',
          speech: '',
        },
        { at: 22.8, x: 68, easing: 'easeInOut' },
        {
          at: 23.1,
          action: 'wave',
          expression: 'winking',
          headEffect: 'sparkles',
          speech: 'Met!',
        },
      ],
    },
    {
      id: 'v2-buddy-after',
      duration: 11.5,
      start: { x: 85, y: 88, scale: 0.86, facing: 'left', action: 'idle' },
    },
  ],
};

export function evaluateContainerShortV2AtTimeMs(
  timeMs: number,
): EvaluatedContainerShortState {
  const clampedMs = Math.max(
    0,
    Math.min(STORY_TOTAL_DURATION_SEC * 1000 - 1, timeMs),
  );
  const timeSec = +(clampedMs / 1000).toFixed(3);

  const act =
    STORY_V2_ACTS.find((a) => timeSec >= a.startSec && timeSec < a.endSec) ??
    STORY_V2_ACTS[STORY_V2_ACTS.length - 1];

  const beat =
    STORY_V2_BEATS.find((b) => timeSec >= b.startSec && timeSec < b.endSec) ??
    STORY_V2_BEATS[STORY_V2_BEATS.length - 1];

  const beatElapsed = Math.max(0, timeSec - beat.startSec);
  const beatSpan = Math.max(0.1, beat.endSec - beat.startSec);
  const beatProgress = Math.min(1, beatElapsed / beatSpan);

  // Act 1: Bars pop in nicely when b1-setup starts at 5.6s
  const barRevealProgress =
    timeSec < 5.6
      ? 0.15
      : timeSec < 8.4
        ? Math.min(1, 0.15 + ((timeSec - 5.6) / 2.8) * 0.85)
        : 1;

  const waterFillProgress =
    beat.fillTarget <= 0
      ? 0
      : beat.id === 'b1-setup' ||
          beat.id === 'b2-rule' ||
          beat.id === 'b4-aha' ||
          beat.id === 'b5-dryrun-2'
        ? +(beat.fillTarget * Math.min(1, beatElapsed / 0.8)).toFixed(3)
        : beat.fillTarget;

  const wavePhase = +(timeSec * 3.4).toFixed(3);

  // Brute force pair scanner in Act 3 (35 - 52s)
  let scanPair: { a: number; b: number } | null = null;
  let brutePairsLabel = '0 / 36';
  if (act.id === 'v2-act-3-brute') {
    const actElapsed = timeSec - 35;
    const step = Math.floor(actElapsed * 7);
    let idx = 0;
    outer: for (let a = 0; a < CONTAINER_HEIGHTS.length; a++) {
      for (let b = a + 1; b < CONTAINER_HEIGHTS.length; b++) {
        if (idx === step % 36) {
          scanPair = { a, b };
          break outer;
        }
        idx++;
      }
    }
    if (timeSec < 41.1) {
      const checked = Math.min(36, Math.floor((actElapsed / 5.8) * 36) + 1);
      brutePairsLabel = `${checked} / 36 (n = 9)`;
    } else {
      const scaleT = Math.min(1, (timeSec - 41.1) / 6.5);
      const billions = Math.round(scaleT * 4_999_950_000);
      brutePairsLabel = `${billions.toLocaleString('en-US')} pairs!`;
    }
  }

  // Smooth inward pointer sweep during b5-dryrun-3 (95.1 - 101.1s)
  let leftIdx = beat.leftIdx;
  let rightIdx = beat.rightIdx;
  let eliminatedIndices = beat.eliminatedIndices ?? [];
  let scoreboard = beat.scoreboard ?? null;

  if (beat.id === 'b5-dryrun-3') {
    if (beatProgress < 0.25) {
      leftIdx = 1;
      rightIdx = 7;
      eliminatedIndices = [0, 8];
      scoreboard = makeScore(1, 7, 49, false, '6 × 3 = 18 < 49 → Move R ← 6');
    } else if (beatProgress < 0.5) {
      leftIdx = 1;
      rightIdx = 6;
      eliminatedIndices = [0, 7, 8];
      scoreboard = makeScore(1, 6, 49, false, '5 × 8 = 40 < 49 → Move L → 2..5');
    } else if (beatProgress < 0.78) {
      leftIdx = 3;
      rightIdx = 6;
      eliminatedIndices = [0, 1, 2, 7, 8];
      scoreboard = makeScore(3, 6, 49, false, '3 × 2 = 6 < 49 → Move L → 6');
    } else {
      leftIdx = 6;
      rightIdx = 6;
      eliminatedIndices = [0, 1, 2, 3, 4, 5, 7, 8];
      scoreboard = {
        leftIdx: 6,
        rightIdx: 6,
        leftHeight: 8,
        rightHeight: 8,
        width: 0,
        minHeight: 8,
        currentArea: 0,
        maxArea: 49,
        isNewRecord: true,
        decisionHint: 'Pointers met (L == R) → Max = 49!',
      };
    }
  }

  const narratorFrame = evaluateVideoAtTimeMs(NARRATOR_V2_SCRIPT, clampedMs);
  const buddyFrame = beat.showBuddy
    ? evaluateVideoAtTimeMs(BUDDY_V2_SCRIPT, clampedMs)
    : null;

  return {
    timeSec,
    totalDurationSec: STORY_TOTAL_DURATION_SEC,
    act,
    beat,
    barRevealProgress,
    leftIdx,
    rightIdx,
    waterFillProgress,
    wavePhase,
    slantMode: beat.slantMode ?? 'none',
    showBrackets: beat.showBrackets ?? false,
    bestContainer: beat.bestContainer ?? null,
    eliminatedIndices,
    scanPair,
    brutePairsLabel,
    upperView: beat.upperView,
    boardMode: beat.boardMode,
    scoreboard,
    codeLines: beat.codeLines ?? [3, 4, 5],
    narratorFrame,
    buddyFrame,
  };
}
