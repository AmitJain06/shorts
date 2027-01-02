import { CaptionSegment } from '../components/doodle-caption-banner/doodle-caption-banner';
import {
  FormulaBoardMode,
  ScoreboardData,
} from '../components/doodle-formula-board/doodle-formula-board';
import { BestContainerSnapshot } from '../components/doodle-water-container/doodle-water-container';
import {
  DoodleVideoScript,
  EvaluatedVideoFrame,
  evaluateVideoAtTimeMs,
} from './doodle-script';

export const CONTAINER_HEIGHTS: readonly number[] = [1, 8, 6, 2, 5, 4, 8, 3, 7];
export const STORY_FPS = 60;
export const STORY_TOTAL_DURATION_SEC = 115;

export interface StoryActMeta {
  id: string;
  index: number;
  badge: string;
  title: string;
  startSec: number;
  endSec: number;
  accent: string;
}

export const STORY_ACTS: readonly StoryActMeta[] = [
  {
    id: 'act-1-hook',
    index: 0,
    badge: 'ACT 1 • HOOK',
    title: '9 Walls & The Water Challenge',
    startSec: 0,
    endSec: 16,
    accent: '#0284c7',
  },
  {
    id: 'act-2-gravity',
    index: 1,
    badge: 'ACT 2 • RULE',
    title: 'No Slanting & Area Formula',
    startSec: 16,
    endSec: 32,
    accent: '#e06558',
  },
  {
    id: 'act-3-brute',
    index: 2,
    badge: 'ACT 3 • TRAP',
    title: 'Why O(n²) Brute Force Fails',
    startSec: 32,
    endSec: 46,
    accent: '#dc2626',
  },
  {
    id: 'act-4-proof',
    index: 3,
    badge: 'ACT 4 • AHA!',
    title: 'Why Moving the Shorter Wall Works',
    startSec: 46,
    endSec: 68,
    accent: '#eab308',
  },
  {
    id: 'act-5-dryrun',
    index: 4,
    badge: 'ACT 5 • TRACE',
    title: 'Two-Pointer Walkthrough to 49',
    startSec: 68,
    endSec: 98,
    accent: '#10b981',
  },
  {
    id: 'act-6-code',
    index: 5,
    badge: 'ACT 6 • CODE',
    title: 'Clean O(n) Code & Complexity',
    startSec: 98,
    endSec: 115,
    accent: '#8b5cf6',
  },
];

export interface StoryBeat {
  id: string;
  startSec: number;
  endSec: number;
  stepTag: string;
  narration: string;
  captions: readonly CaptionSegment[];
  upperView: 'board' | 'code';
  boardMode: FormulaBoardMode;
  codeLines?: readonly number[];
  leftIdx: number | null;
  rightIdx: number | null;
  fillTarget: number;
  slantMode?: 'none' | 'spill';
  showBrackets?: boolean;
  bestContainer?: BestContainerSnapshot | null;
  eliminatedIndices?: readonly number[];
  scoreboard?: ScoreboardData | null;
  showBuddy?: boolean;
}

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

export const STORY_BEATS: readonly StoryBeat[] = [
  // --- ACT 1: THE HOOK (0 - 16s) ---
  {
    id: 'b1-enter',
    startSec: 0,
    endSec: 5.5,
    stepTag: 'GOOGLE • AMAZON • META INTERVIEW',
    narration:
      'Can you solve LeetCode 11? If not, you are NOT ready for Google or Amazon interviews!',
    captions: [
      { text: 'Can you solve ', tone: 'normal' },
      { text: 'LeetCode #11? ', tone: 'gold' },
      { text: 'Asked at ', tone: 'normal' },
      { text: 'Google, Amazon & Meta!', tone: 'coral' },
    ],
    upperView: 'board',
    boardMode: 'hook',
    leftIdx: null,
    rightIdx: null,
    fillTarget: 0,
  },
  {
    id: 'b2-question',
    startSec: 5.5,
    endSec: 11,
    stepTag: 'CONTAINER WITH MOST WATER',
    narration:
      'You get 9 vertical walls. Pick ANY 2 walls that trap the MOST water between them.',
    captions: [
      { text: 'Pick ' },
      { text: '2 walls ', tone: 'coral' },
      { text: 'that trap the ' },
      { text: 'MOST water!', tone: 'blue' },
    ],
    upperView: 'board',
    boardMode: 'hook',
    leftIdx: 2,
    rightIdx: 6,
    fillTarget: 0.85,
  },
  {
    id: 'b3-compare-guess',
    startSec: 11,
    endSec: 16,
    stepTag: 'TALLEST OR WIDEST?',
    narration:
      'Tallest walls? Widest walls? Most candidates guess wrong here.',
    captions: [
      { text: 'Tallest walls? Widest walls? ' },
      { text: 'Most guess WRONG!', tone: 'gold' },
    ],
    upperView: 'board',
    boardMode: 'hook',
    leftIdx: 1,
    rightIdx: 6,
    fillTarget: 1,
  },

  // --- ACT 2: NO SLANTING & FORMULA (16 - 32s) ---
  {
    id: 'b4-spill-rule',
    startSec: 16,
    endSec: 22,
    stepTag: 'RULE #1 • GRAVITY',
    narration:
      'Notice one strict rule: you cannot slant the container! If you pour past the shorter wall, water spills right out!',
    captions: [
      { text: 'Rule #1: ' },
      { text: 'NO SLANTING! ', tone: 'coral' },
      { text: 'Water spills over the ' },
      { text: 'shorter wall!', tone: 'blue' },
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
    id: 'b5-level-formula',
    startSec: 22,
    endSec: 27.5,
    stepTag: 'FLAT WATER LEVEL',
    narration:
      'Water always stays level at the minimum of the two heights. So the shorter wall is ALWAYS the bottleneck!',
    captions: [
      { text: 'Water caps at ' },
      { text: 'min(height[L], height[R]) ', tone: 'coral' },
      { text: '— the shorter line limits us!' },
    ],
    upperView: 'board',
    boardMode: 'formula',
    leftIdx: 1,
    rightIdx: 8,
    fillTarget: 1,
    slantMode: 'none',
    showBrackets: true,
  },
  {
    id: 'b6-width-times-height',
    startSec: 27.5,
    endSec: 32,
    stepTag: 'AREA EQUATION',
    narration:
      'Multiply width, R minus L, by that shorter height, and you get the exact water area!',
    captions: [
      { text: 'Area = ' },
      { text: '(R − L) ', tone: 'gold' },
      { text: '× ' },
      { text: 'min(h[L], h[R])', tone: 'coral' },
    ],
    upperView: 'board',
    boardMode: 'formula',
    leftIdx: 1,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
  },

  // --- ACT 3: BRUTE FORCE TRAP (32 - 46s) ---
  {
    id: 'b7-brute-scan',
    startSec: 32,
    endSec: 39,
    stepTag: 'NAIVE IDEA • NESTED LOOPS',
    narration:
      'What if we check every possible pair of walls with two nested loops? For 9 walls, that is 36 pairs.',
    captions: [
      { text: 'Brute Force checks ' },
      { text: 'EVERY pair (L, R) ', tone: 'coral' },
      { text: 'with 2 nested loops...' },
    ],
    upperView: 'board',
    boardMode: 'brute',
    leftIdx: null,
    rightIdx: null,
    fillTarget: 0,
  },
  {
    id: 'b8-brute-tle',
    startSec: 39,
    endSec: 46,
    stepTag: 'O(n²) = TIME LIMIT EXCEEDED',
    narration:
      'In LeetCode, n reaches 100,000! That is 5 BILLION pairs — O of n squared crashes with Time Limit Exceeded!',
    captions: [
      { text: 'n = 100,000 → ' },
      { text: '5 BILLION pairs! ', tone: 'coral' },
      { text: 'O(n²) = Instant TLE!', tone: 'gold' },
    ],
    upperView: 'board',
    boardMode: 'brute',
    leftIdx: null,
    rightIdx: null,
    fillTarget: 0,
  },

  // --- ACT 4: THE TWO-POINTER PROOF (46 - 68s) ---
  {
    id: 'b9-aha-widest',
    startSec: 46,
    endSec: 53,
    stepTag: 'AHA! START AT MAX WIDTH',
    narration:
      'Wait — let us think smart! Start as WIDE as possible: Left pointer at 0, Right pointer at 8. Width is 8, height is min of 1 and 7, so Area is 8.',
    captions: [
      { text: 'Start ' },
      { text: 'MAX WIDTH: ', tone: 'gold' },
      { text: 'L=0 (h=1), R=8 (h=7) → ' },
      { text: 'Area = 8 × 1 = 8', tone: 'blue' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 0,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
    scoreboard: makeScore(0, 8, 8, true, 'Which pointer should move inward?'),
  },
  {
    id: 'b10-proof-question',
    startSec: 53,
    endSec: 60.5,
    stepTag: 'THE MILLION-DOLLAR QUESTION',
    narration:
      'To find more water as we narrow the width, we MUST find a taller bottleneck! Look at L equals 0 with tiny height 1.',
    captions: [
      { text: 'As pointers move in, ' },
      { text: 'Width ALWAYS shrinks! ', tone: 'coral' },
      { text: 'Only a TALLER wall can win!' },
    ],
    upperView: 'board',
    boardMode: 'proof',
    leftIdx: 0,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
  },
  {
    id: 'b11-proof-elimination',
    startSec: 60.5,
    endSec: 68,
    stepTag: 'MATHEMATICAL ELIMINATION',
    narration:
      'If we keep L at height 1 and move R inward, width shrinks to 7, 6, 5, AND height can NEVER exceed 1! So every other pair with L equals 0 is guaranteed smaller! Discard L!',
    captions: [
      { text: 'Keeping h[L]=1 traps height ≤ 1 while width shrinks → ' },
      { text: 'ALWAYS move the SHORTER wall!', tone: 'green' },
    ],
    upperView: 'board',
    boardMode: 'proof',
    leftIdx: 0,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
  },

  // --- ACT 5: TWO-POINTER WALKTHROUGH (68 - 98s) ---
  {
    id: 'b12-step-0-8',
    startSec: 68,
    endSec: 72.5,
    stepTag: 'STEP 1 • L=0, R=8',
    narration:
      'Let us run Two Pointers! At L=0 and R=8, 1 is shorter than 7, so Left buddy steps right to index 1!',
    captions: [
      { text: 'h[0]=1 < h[8]=7 ', tone: 'coral' },
      { text: '→ Move ' },
      { text: 'L → 1 ', tone: 'gold' },
      { text: '(7 pairs skipped at once!)' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 0,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
    scoreboard: makeScore(0, 8, 8, false, 'h[0]=1 < h[8]=7 → Move L → 1'),
    showBuddy: true,
  },
  {
    id: 'b13-step-1-8-record',
    startSec: 72.5,
    endSec: 79.5,
    stepTag: 'STEP 2 • NEW MAX = 49!',
    narration:
      'Boom! At L=1 height 8, and R=8 height 7: width is 7, min height is 7. 7 times 7 equals 49! Massive new record!',
    captions: [
      { text: 'L=1 (8), R=8 (7) → ' },
      { text: '7 × 7 = 49! ', tone: 'gold' },
      { text: 'NEW MAX WATER RECORD!', tone: 'green' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 1,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
    bestContainer: BEST_49,
    eliminatedIndices: [0],
    scoreboard: makeScore(1, 8, 49, true, 'h[8]=7 < h[1]=8 → ← Move R to 7'),
    showBuddy: true,
  },
  {
    id: 'b14-step-1-7',
    startSec: 79.5,
    endSec: 84.5,
    stepTag: 'STEP 3 • L=1, R=7',
    narration:
      'Now right wall 7 is shorter than left wall 8, so Right buddy moves left to index 7: height 3. 6 times 3 is 18, max stays 49.',
    captions: [
      { text: 'R steps to 7 (h=3): ' },
      { text: '6 × 3 = 18 < 49. ', tone: 'blue' },
      { text: 'h[7]=3 < 8 → Move R → 6', tone: 'coral' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 1,
    rightIdx: 7,
    fillTarget: 1,
    showBrackets: true,
    bestContainer: BEST_49,
    eliminatedIndices: [0, 8],
    scoreboard: makeScore(1, 7, 49, false, 'h[7]=3 < h[1]=8 → ← Move R to 6'),
    showBuddy: true,
  },
  {
    id: 'b15-step-1-6-tie',
    startSec: 84.5,
    endSec: 90,
    stepTag: 'STEP 4 • 8 vs 8 TIE!',
    narration:
      'At L=1 and R=6, both walls are height 8! Area is 5 times 8 equals 40. On a tie, moving EITHER pointer works because beating 8 requires two taller inner walls!',
    captions: [
      { text: 'Tie! h[1]=8 & h[6]=8 → Area = 40. ' },
      { text: 'Move either pointer! (L → 2)', tone: 'gold' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 1,
    rightIdx: 6,
    fillTarget: 1,
    showBrackets: true,
    bestContainer: BEST_49,
    eliminatedIndices: [0, 7, 8],
    scoreboard: makeScore(1, 6, 49, false, 'Tie 8 == 8 → Move L → 2'),
    showBuddy: true,
  },
  {
    id: 'b16-fast-sweep-1',
    startSec: 90,
    endSec: 94,
    stepTag: 'STEPS 5-6 • NARROWING IN',
    narration:
      'L sweeps past index 2 giving 24, then index 3 giving 6...',
    captions: [
      { text: '(2,6) → 4×6 = 24  •  (3,6) → 3×2 = 6 ', tone: 'blue' },
      { text: '(Golden best 49 holds strong!)', tone: 'gold' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 2,
    rightIdx: 6,
    fillTarget: 1,
    bestContainer: BEST_49,
    eliminatedIndices: [0, 1, 7, 8],
    scoreboard: makeScore(2, 6, 49, false, 'h[2]=6 <= h[6]=8 → Move L → 3..5'),
    showBuddy: true,
  },
  {
    id: 'b17-fast-sweep-meet',
    startSec: 94,
    endSec: 98,
    stepTag: 'STEPS 7-8 • POINTERS MEET!',
    narration:
      'Index 4 gives 10, index 5 gives 4, and L meets R at index 6! Loop finished — Maximum Water is 49!',
    captions: [
      { text: '(4,6)→10 • (5,6)→4 → ' },
      { text: 'L meets R! ', tone: 'coral' },
      { text: 'Winner: MAX = 49!', tone: 'green' },
    ],
    upperView: 'board',
    boardMode: 'scoreboard',
    leftIdx: 5,
    rightIdx: 6,
    fillTarget: 1,
    bestContainer: BEST_49,
    eliminatedIndices: [0, 1, 2, 3, 4, 7, 8],
    scoreboard: makeScore(5, 6, 49, false, 'L meets R at 6 → Done! Return 49'),
    showBuddy: true,
  },

  // --- ACT 6: CLEAN CODE & COMPLEXITY (98 - 115s) ---
  {
    id: 'b18-code-init',
    startSec: 98,
    endSec: 103.5,
    stepTag: 'CLEAN 10-LINE CODE',
    narration:
      'Look how clean the code is: set l equals 0, r equals n minus 1, and loop while l is less than r.',
    captions: [
      { text: 'Initialize ' },
      { text: 'l = 0, r = n - 1 ', tone: 'blue' },
      { text: 'and loop ' },
      { text: 'while l < r:', tone: 'gold' },
    ],
    upperView: 'code',
    boardMode: 'scoreboard',
    codeLines: [2, 3],
    leftIdx: 1,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
  },
  {
    id: 'b19-code-area-branch',
    startSec: 103.5,
    endSec: 109.5,
    stepTag: 'GREEDY POINTER STEP',
    narration:
      'Update best with width times min height. If left height is less than or equal to right height, increment l; otherwise decrement r!',
    captions: [
      { text: 'Update ' },
      { text: 'best', tone: 'gold' },
      { text: ', then ' },
      { text: 'if h[l] <= h[r]: l += 1 else: r -= 1', tone: 'green' },
    ],
    upperView: 'code',
    boardMode: 'scoreboard',
    codeLines: [4, 5, 6, 7, 8, 9],
    leftIdx: 1,
    rightIdx: 8,
    fillTarget: 1,
    showBrackets: true,
  },
  {
    id: 'b20-outro-complexity',
    startSec: 109.5,
    endSec: 115,
    stepTag: 'OPTIMAL • O(n) TIME • O(1) SPACE',
    narration:
      'Each step drops one wall forever: O of n time in a single pass, and O of 1 memory! Subscribe for the next Doodle Algorithm Short!',
    captions: [
      { text: 'O(n) Time • O(1) Space! ', tone: 'green' },
      { text: 'Like & Subscribe for more Doodle DSA!', tone: 'gold' },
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
 * Full 115-second deterministic v2 character script for the primary Doodle Narrator / Pointer L.
 */
export const NARRATOR_STORY_SCRIPT: DoodleVideoScript = {
  version: 2,
  fps: STORY_FPS,
  stage: {
    aspectRatio: '9:16',
    background: 'stage',
  },
  character: {
    emblem: 'heart',
    strokeScale: 1,
  },
  scenes: [
    // Act 1 (0..16s): Walk in carrying water bucket, then point up at the 9 walls
    {
      id: 'act1-hook',
      duration: 16,
      start: {
        x: 14,
        y: 88,
        scale: 0.92,
        facing: 'right',
        action: 'walk',
        expression: 'smiling',
        propR: 'water-bucket',
        look: { x: 0.4, y: -0.1 },
      },
      keyframes: [
        { at: 2.8, x: 42, easing: 'easeInOut' },
        {
          at: 3.0,
          action: 'idle',
          pose: 'presenting',
          expression: 'happy',
          speech: '9 walls!',
        },
        {
          at: 5.5,
          pose: 'pointingHigh',
          propL: 'water-bucket',
          propR: 'pointer-wand',
          headEffect: 'question',
          expression: 'surprised',
          look: { x: 0.2, y: -0.6 },
          speech: 'Most water?',
        },
        {
          at: 11.0,
          x: 54,
          action: 'walk',
          headEffect: 'question',
          expression: 'happy',
          speech: '',
          easing: 'easeInOut',
        },
        {
          at: 12.6,
          x: 54,
          action: 'idle',
          pose: 'thinking',
          propL: 'none',
          propR: 'pointer-wand',
          look: { x: -0.2, y: -0.5 },
          speech: 'Tall or wide?',
        },
      ],
    },

    // Act 2 (16..32s): Pour water -> spills! Pull out spirit level & ruler tape
    {
      id: 'act2-gravity',
      duration: 16,
      start: {
        x: 54,
        y: 88,
        scale: 0.92,
        facing: 'right',
        action: 'idle',
        pose: 'presenting',
        expression: 'surprised',
        propR: 'water-bucket-spill',
        headEffect: 'exclamation',
        look: { x: 0.35, y: -0.5 },
        speech: 'Oops! Spills!',
      },
      keyframes: [
        {
          at: 6.0,
          pose: 'presenting',
          expression: 'smiling',
          propR: 'level-gauge',
          headEffect: 'none',
          speech: 'Must stay flat!',
          easing: 'easeInOut',
        },
        {
          at: 11.5,
          pose: 'holdingBoth',
          expression: 'happy',
          propL: 'level-gauge',
          propR: 'ruler-tape',
          speech: 'Width × min Height!',
          easing: 'easeInOut',
        },
      ],
    },

    // Act 3 (32..46s): O(n^2) Brute Force stopwatch panic & TLE collapse
    {
      id: 'act3-brute',
      duration: 14,
      start: {
        x: 50,
        y: 88,
        scale: 0.94,
        facing: 'right',
        action: { type: 'run', cadence: 1.15, intensity: 0.6 },
        expression: 'surprised',
        propR: 'stopwatch',
        headEffect: 'sweat',
        speech: '36... 10,000...',
      },
      keyframes: [
        { at: 3.2, x: 34, easing: 'easeInOut' },
        { at: 6.5, x: 64, facing: 'left', easing: 'easeInOut' },
        {
          at: 7.2,
          x: 50,
          facing: 'right',
          action: { type: 'sob', cadence: 1.2, intensity: 1.0 },
          pose: 'grief',
          expression: 'crying',
          propL: 'placard',
          propText: 'TLE! O(n²)',
          propR: 'stopwatch',
          headEffect: 'sweat',
          speech: '5 BILLION pairs?!',
          easing: 'easeInOut',
        },
      ],
    },

    // Act 4 (46..68s): Lightbulb epiphany! Magnifying glass on L=0 (h=1) bottleneck
    {
      id: 'act4-proof',
      duration: 22,
      start: {
        x: 50,
        y: 88,
        scale: 0.95,
        facing: 'right',
        action: 'jump',
        expression: 'excited',
        headEffect: 'lightbulb',
        propR: 'pointer-wand',
        speech: 'Aha! Two Pointers!',
      },
      keyframes: [
        {
          at: 2.2,
          action: 'walk',
          expression: 'smiling',
          speech: 'Start widest!',
        },
        {
          at: 4.5,
          x: 22,
          action: 'idle',
          pose: 'pointingHigh',
          expression: 'happy',
          headEffect: 'lightbulb',
          propR: 'pointer-wand',
          look: { x: 0.3, y: -0.5 },
          speech: 'L=0 (h=1)',
          easing: 'easeInOut',
        },
        {
          at: 7.5,
          pose: 'presenting',
          expression: 'surprised',
          headEffect: 'question',
          propR: 'magnifying-glass',
          speech: 'Keep h=1?',
        },
        {
          at: 14.5,
          pose: 'pointingHigh',
          expression: 'winking',
          headEffect: 'lightbulb',
          propL: 'sign-L',
          propR: 'pointer-wand',
          speech: 'Drop shorter L!',
        },
      ],
    },

    // Act 5 (68..98s, duration 30s): Walk L pointer across indices 0 -> 1 -> 2..6
    {
      id: 'act5-dryrun',
      duration: 30,
      start: {
        x: 18,
        y: 88,
        scale: 0.88,
        facing: 'right',
        action: 'idle',
        pose: 'presenting',
        expression: 'smiling',
        propR: 'sign-L',
        speech: 'L=0 → 1',
      },
      keyframes: [
        // Step L: 0 -> 1 at t=4.2s (global 72.2s)
        { at: 3.4, action: 'walk', speech: '' },
        { at: 4.6, x: 27, easing: 'easeInOut' },
        // Hit MAX = 49 at global 72.6s! Celebrate!
        {
          at: 4.8,
          action: 'cheer',
          expression: 'excited',
          headEffect: 'sparkles',
          propL: 'placard',
          propText: 'MAX = 49!',
          propR: 'sign-L',
          speech: '7 × 7 = 49!',
        },
        // Hold at L=1 while R buddy moves 8 -> 7 -> 6 (global 79.5..90s -> local 11.5..22s)
        {
          at: 11.5,
          action: 'idle',
          pose: 'presenting',
          expression: 'happy',
          headEffect: 'none',
          propL: 'none',
          propR: 'sign-L',
          speech: 'h=8 holds!',
        },
        {
          at: 16.5,
          expression: 'winking',
          speech: '8 == 8 Tie!',
        },
        // Local 21.5s..28s (global 89.5..96s): L sweeps 1 -> 2 -> 3 -> 4 -> 5 -> 6!
        { at: 21.5, action: 'walk', expression: 'smiling', speech: 'Sweep L →' },
        { at: 23.2, x: 36, easing: 'linear' },
        { at: 24.8, x: 45, easing: 'linear' },
        { at: 26.2, x: 54, easing: 'linear' },
        { at: 27.4, x: 58, easing: 'easeOut' },
        {
          at: 27.6,
          action: 'wave',
          expression: 'excited',
          headEffect: 'sparkles',
          speech: 'Met at 6!',
        },
      ],
    },

    // Act 6 (98..115s, duration 17s): Clean Code & O(n) Trophy Finale
    {
      id: 'act6-code',
      duration: 17,
      start: {
        x: 50,
        y: 89,
        scale: 0.92,
        facing: 'right',
        action: 'idle',
        pose: 'pointingHigh',
        expression: 'smiling',
        propL: 'trophy',
        propR: 'pointer-wand',
        look: { x: 0, y: -0.6 },
        speech: '10 lines!',
      },
      keyframes: [
        {
          at: 5.5,
          pose: 'presenting',
          expression: 'happy',
          propL: 'trophy',
          propR: 'placard',
          propText: 'O(n) TIME',
          speech: 'Single pass!',
        },
        {
          at: 11.5,
          action: 'cheer',
          expression: 'winking',
          headEffect: 'sparkles',
          propL: 'trophy',
          propR: 'placard',
          propText: 'MAX = 49',
          speech: 'Subscribe!',
        },
      ],
    },
  ],
};

/**
 * Secondary Doodle Buddy representing Pointer R during Act 5 (68s..98s).
 */
export const BUDDY_R_STORY_SCRIPT: DoodleVideoScript = {
  version: 2,
  fps: STORY_FPS,
  stage: {
    aspectRatio: '9:16',
    background: 'stage',
  },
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
      id: 'buddy-wait',
      duration: 68,
      start: { x: 86, y: 88, scale: 0.86, facing: 'left', action: 'idle' },
    },
    {
      id: 'buddy-act5',
      duration: 30,
      start: {
        x: 84,
        y: 88,
        scale: 0.86,
        facing: 'left',
        action: 'idle',
        pose: 'presenting',
        expression: 'happy',
        propR: 'sign-R',
        speech: 'R=8 (h=7)',
      },
      keyframes: [
        {
          at: 4.8,
          action: 'cheer',
          expression: 'excited',
          speech: '49!!',
        },
        {
          at: 8.0,
          action: 'idle',
          pose: 'presenting',
          expression: 'smiling',
          speech: '',
        },
        // Move R: 8 -> 7 at local 11.2s (global 79.2s)
        { at: 10.8, action: 'walk' },
        { at: 12.0, x: 76, easing: 'easeInOut' },
        {
          at: 12.2,
          action: 'idle',
          pose: 'presenting',
          expression: 'surprised',
          speech: 'R=7 (h=3)',
        },
        // Move R: 7 -> 6 at local 15.8s (global 83.8s)
        { at: 15.5, action: 'walk', speech: '' },
        { at: 16.7, x: 69, easing: 'easeInOut' },
        {
          at: 16.9,
          action: 'idle',
          pose: 'presenting',
          expression: 'happy',
          speech: 'R=6 (h=8)',
        },
        {
          at: 22.0,
          speech: '',
        },
        {
          at: 27.5,
          action: 'wave',
          expression: 'winking',
          headEffect: 'sparkles',
          speech: 'Done!',
        },
      ],
    },
    {
      id: 'buddy-after',
      duration: 17,
      start: { x: 86, y: 88, scale: 0.86, facing: 'left', action: 'idle' },
    },
  ],
};

export interface EvaluatedContainerShortState {
  timeSec: number;
  totalDurationSec: number;
  act: StoryActMeta;
  beat: StoryBeat;
  barRevealProgress: number;
  leftIdx: number | null;
  rightIdx: number | null;
  waterFillProgress: number;
  wavePhase: number;
  slantMode: 'none' | 'spill';
  showBrackets: boolean;
  bestContainer: BestContainerSnapshot | null;
  eliminatedIndices: readonly number[];
  scanPair: { a: number; b: number } | null;
  brutePairsLabel: string;
  upperView: 'board' | 'code';
  boardMode: FormulaBoardMode;
  scoreboard: ScoreboardData | null;
  codeLines: readonly number[];
  narratorFrame: EvaluatedVideoFrame;
  buddyFrame: EvaluatedVideoFrame | null;
}

/**
 * Pure deterministic evaluator: given any timestamp `timeMs` in [0, 115000],
 * computes the exact synchronized state of all stage visualizers and actors.
 */
export function evaluateContainerShortAtTimeMs(
  timeMs: number,
): EvaluatedContainerShortState {
  const clampedMs = Math.max(
    0,
    Math.min(STORY_TOTAL_DURATION_SEC * 1000 - 1, timeMs),
  );
  const timeSec = +(clampedMs / 1000).toFixed(3);

  const act =
    STORY_ACTS.find((a) => timeSec >= a.startSec && timeSec < a.endSec) ??
    STORY_ACTS[STORY_ACTS.length - 1];

  const beat =
    STORY_BEATS.find((b) => timeSec >= b.startSec && timeSec < b.endSec) ??
    STORY_BEATS[STORY_BEATS.length - 1];

  const beatElapsed = Math.max(0, timeSec - beat.startSec);
  const beatSpan = Math.max(0.1, beat.endSec - beat.startSec);
  const beatProgress = Math.min(1, beatElapsed / beatSpan);

  // Act 1 wall draw-in over first 3.6 seconds
  const barRevealProgress = timeSec < 3.6 ? Math.min(1, timeSec / 3.2) : 1;

  // Smooth water fill rise over the first 0.75s of a beat when container changes
  const waterFillProgress =
    beat.fillTarget <= 0
      ? 0
      : beat.id === 'b2-question' ||
          beat.id === 'b3-compare-guess' ||
          beat.id === 'b9-aha-widest' ||
          beat.id === 'b13-step-1-8-record'
        ? +(beat.fillTarget * Math.min(1, beatElapsed / 0.75)).toFixed(3)
        : beat.fillTarget;

  // Continuous deterministic water surface wave
  const wavePhase = +(timeSec * 3.4).toFixed(3);

  // Brute force pair scanner & counter during Act 3 (32..46s)
  let scanPair: { a: number; b: number } | null = null;
  let brutePairsLabel = '0 / 36';
  if (act.id === 'act-3-brute') {
    const actElapsed = timeSec - 32;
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
    if (timeSec < 39) {
      const checked = Math.min(36, Math.floor((actElapsed / 6.5) * 36) + 1);
      brutePairsLabel = `${checked} / 36 (n = 9)`;
    } else {
      const scaleT = Math.min(1, (timeSec - 39) / 5.5);
      const billions = Math.round(scaleT * 4_999_950_000);
      brutePairsLabel = `${billions.toLocaleString('en-US')} pairs!`;
    }
  }

  // Dynamic sub-beat sweep during b16 (90..94s) and b17 (94..98s)
  let leftIdx = beat.leftIdx;
  let rightIdx = beat.rightIdx;
  let eliminatedIndices = beat.eliminatedIndices ?? [];
  let scoreboard = beat.scoreboard ?? null;

  if (beat.id === 'b16-fast-sweep-1' && beatProgress >= 0.5) {
    leftIdx = 3;
    rightIdx = 6;
    eliminatedIndices = [0, 1, 2, 7, 8];
    scoreboard = makeScore(3, 6, 49, false, 'h[3]=2 <= h[6]=8 → Move L → 4');
  } else if (beat.id === 'b17-fast-sweep-meet') {
    if (beatProgress < 0.34) {
      leftIdx = 4;
      rightIdx = 6;
      eliminatedIndices = [0, 1, 2, 3, 7, 8];
      scoreboard = makeScore(4, 6, 49, false, 'h[4]=5 <= h[6]=8 → Move L → 5');
    } else if (beatProgress < 0.68) {
      leftIdx = 5;
      rightIdx = 6;
      eliminatedIndices = [0, 1, 2, 3, 4, 7, 8];
      scoreboard = makeScore(5, 6, 49, false, 'h[5]=4 <= h[6]=8 → Move L → 6');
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
        decisionHint: 'L == R (6 == 6) → Loop Ends! Answer = 49',
      };
    }
  }

  const narratorFrame = evaluateVideoAtTimeMs(NARRATOR_STORY_SCRIPT, clampedMs);
  const buddyFrame = beat.showBuddy
    ? evaluateVideoAtTimeMs(BUDDY_R_STORY_SCRIPT, clampedMs)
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
