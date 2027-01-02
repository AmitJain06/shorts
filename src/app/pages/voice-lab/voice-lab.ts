import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  DoodleAnimation,
  DoodleCharacterComponent,
  DoodleExpression,
  DoodleHeadEffect,
} from '../../components/doodle-character/doodle-character';

export type VoiceEmotionId =
  | 'neutral'
  | 'happy'
  | 'excited'
  | 'curious'
  | 'surprised'
  | 'confident'
  | 'panicked'
  | 'crying';

interface VoiceOption {
  id: string;
  label: string;
  lang: 'hi' | 'en';
  role: string;
}

interface EmotionPreset {
  id: VoiceEmotionId;
  label: string;
  ratePct: number;
  pitchHz: number;
  expression: DoodleExpression;
  headEffect: DoodleHeadEffect;
  animation: DoodleAnimation;
  sampleEn: string;
  sampleHi: string;
}

interface ManifestLine {
  beatId: string;
  speaker: string;
  voice: string;
  emotion: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  tempoApplied: number;
  text: string;
}

interface VoiceManifest {
  id: string;
  language: string;
  engine: string;
  totalDurationSec: number;
  audioFile: string;
  lines: ManifestLine[];
}

interface DialogueLine {
  beatId: string;
  startSec: number;
  endSec: number;
  speaker: string;
  emotion: VoiceEmotionId;
  text: string;
}

interface DialogueScript {
  id: string;
  title: string;
  language: 'hi' | 'en';
  totalDurationSec: number;
  output: string;
  voices: {
    edge: Record<string, string>;
    gemini: Record<string, string>;
  };
  lines: DialogueLine[];
}

const PREVIEW_API = 'http://localhost:4300/api/tts/preview';
const DIALOGUE_API = 'http://localhost:4300/api/dialogue';

export const VOICE_OPTIONS: readonly VoiceOption[] = [
  { id: 'hi-IN-MadhurNeural', label: 'Madhur', lang: 'hi', role: 'Hindi Male (L)' },
  { id: 'hi-IN-SwaraNeural', label: 'Swara', lang: 'hi', role: 'Hindi Female (R)' },
  { id: 'en-IN-PrabhatNeural', label: 'Prabhat', lang: 'en', role: 'Indian EN Male (L)' },
  { id: 'en-IN-NeerjaNeural', label: 'Neerja', lang: 'en', role: 'Indian EN Female (R)' },
  { id: 'en-US-GuyNeural', label: 'Guy', lang: 'en', role: 'US EN Male' },
  { id: 'en-US-AriaNeural', label: 'Aria', lang: 'en', role: 'US EN Female' },
  { id: 'en-US-AnaNeural', label: 'Ana', lang: 'en', role: 'Playful Cartoon EN' },
];

export const EMOTION_PRESETS: readonly EmotionPreset[] = [
  {
    id: 'neutral',
    label: 'Neutral',
    ratePct: 0,
    pitchHz: 0,
    expression: 'happy',
    headEffect: 'none',
    animation: 'idle',
    sampleEn: 'Can you solve LeetCode 11? If not, you are not ready for Google interviews!',
    sampleHi: 'Can you solve LeetCode 11? Agar nahi, toh Google interview ke liye ready nahi ho!',
  },
  {
    id: 'happy',
    label: 'Happy',
    ratePct: 8,
    pitchHz: 6,
    expression: 'smiling',
    headEffect: 'sparkles',
    animation: 'idle',
    sampleEn: 'Nice! Multiply width by the shorter height and you get the area!',
    sampleHi: 'बढ़िया! चौड़ाई को छोटी ऊंचाई से गुणा करो और एरिया मिल जाएगा!',
  },
  {
    id: 'excited',
    label: 'Excited',
    ratePct: 14,
    pitchHz: 12,
    expression: 'excited',
    headEffect: 'sparkles',
    animation: 'jump',
    sampleEn: 'Whoa! Seven times seven equals forty-nine! Huge new record!',
    sampleHi: 'Whoa! Seven into seven equals forty-nine! New max record!',
  },
  {
    id: 'curious',
    label: 'Curious',
    ratePct: 2,
    pitchHz: 5,
    expression: 'happy',
    headEffect: 'question',
    animation: 'idle',
    sampleEn: 'Wait... which two walls can trap the most water?',
    sampleHi: 'रुको... कौन सी दो दीवारें सबसे ज़्यादा पानी रोक सकती हैं?',
  },
  {
    id: 'surprised',
    label: 'Surprised',
    ratePct: 10,
    pitchHz: 14,
    expression: 'surprised',
    headEffect: 'exclamation',
    animation: 'idle',
    sampleEn: 'Oops! No slanting! Pour higher and water spills right out!',
    sampleHi: 'अरे! तिरछा नहीं कर सकते! पानी बाहर गिर जाएगा!',
  },
  {
    id: 'confident',
    label: 'Confident',
    ratePct: 4,
    pitchHz: -2,
    expression: 'winking',
    headEffect: 'lightbulb',
    animation: 'idle',
    sampleEn: 'Always move the shorter pointer inward. One single pass, O of n!',
    sampleHi: 'हमेशा छोटी दीवार वाला पॉइंटर अंदर बढ़ाओ। बस एक पास, ओ ऑफ एन!',
  },
  {
    id: 'panicked',
    label: 'Panicked',
    ratePct: 20,
    pitchHz: 8,
    expression: 'surprised',
    headEffect: 'sweat',
    animation: 'walk',
    sampleEn: 'Oh no! Checking every pair takes five billion operations!',
    sampleHi: 'अरे नहीं! हर जोड़ी चेक करने में पांच अरब स्टेप्स लगेंगे!',
  },
  {
    id: 'crying',
    label: 'Crying / TLE',
    ratePct: -10,
    pitchHz: -8,
    expression: 'crying',
    headEffect: 'sweat',
    animation: 'none',
    sampleEn: 'Time Limit Exceeded... brute force is just too slow!',
    sampleHi: 'Brute force mein five billion pairs! Seedha Time Limit Exceeded!',
  },
];

@Component({
  selector: 'app-voice-lab',
  imports: [RouterLink, DoodleCharacterComponent],
  templateUrl: './voice-lab.html',
  styleUrl: './voice-lab.scss',
})
export class VoiceLabComponent implements OnDestroy {
  @ViewChild('previewAudioEl') private previewAudioRef?: ElementRef<HTMLAudioElement>;
  @ViewChild('storyAudioEl') private storyAudioRef?: ElementRef<HTMLAudioElement>;

  protected readonly voices = VOICE_OPTIONS;
  protected readonly emotions = EMOTION_PRESETS;

  protected readonly selectedVoiceId = signal<string>('hi-IN-MadhurNeural');
  protected readonly selectedEmotionId = signal<VoiceEmotionId>('excited');
  protected readonly ratePct = signal<number>(14);
  protected readonly pitchHz = signal<number>(12);
  protected readonly text = signal<string>(EMOTION_PRESETS[2].sampleHi);

  protected readonly isGenerating = signal(false);
  protected readonly isSpeaking = signal(false);
  protected readonly statusMsg = signal<string | null>(null);
  protected readonly errorMsg = signal<string | null>(null);
  protected readonly previewAudioUrl = signal<string | null>(null);

  // Story Track Auditor state
  protected readonly storyLang = signal<'en' | 'hi'>('hi');
  protected readonly manifest = signal<VoiceManifest | null>(null);
  protected readonly activeBeatId = signal<string | null>(null);

  // Full Script Dialogue Editor state
  protected readonly editorScript = signal<DialogueScript | null>(null);
  protected readonly editorDirty = signal(false);
  protected readonly editorBusy = signal(false);
  protected readonly editorStatus = signal<string | null>(null);
  protected readonly editorError = signal<string | null>(null);

  protected readonly selectedVoice = computed(
    () => this.voices.find((v) => v.id === this.selectedVoiceId()) ?? this.voices[0],
  );

  protected readonly selectedEmotion = computed(
    () => this.emotions.find((e) => e.id === this.selectedEmotionId()) ?? this.emotions[0],
  );

  protected readonly storyAudioUrl = computed(() =>
    this.storyLang() === 'hi'
      ? '/audio/container-water-hi.mp3'
      : '/audio/container-water-en.mp3',
  );

  private currentObjectUrl: string | null = null;
  private stopAtTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadManifest('hi');
      this.loadDialogueEditor('hi');
    }
  }

  ngOnDestroy(): void {
    this.revokeObjectUrl();
    this.clearStopTimer();
  }

  protected selectVoice(voice: VoiceOption): void {
    const prevLang = this.selectedVoice().lang;
    this.selectedVoiceId.set(voice.id);
    if (voice.lang !== prevLang) {
      const em = this.selectedEmotion();
      this.text.set(voice.lang === 'hi' ? em.sampleHi : em.sampleEn);
    }
  }

  protected selectEmotion(emotion: EmotionPreset): void {
    this.selectedEmotionId.set(emotion.id);
    this.ratePct.set(emotion.ratePct);
    this.pitchHz.set(emotion.pitchHz);
    this.text.set(this.selectedVoice().lang === 'hi' ? emotion.sampleHi : emotion.sampleEn);
  }

  protected useSample(lang: 'en' | 'hi'): void {
    const em = this.selectedEmotion();
    this.text.set(lang === 'hi' ? em.sampleHi : em.sampleEn);
    if (lang === 'hi' && this.selectedVoice().lang !== 'hi') {
      this.selectedVoiceId.set('hi-IN-MadhurNeural');
    } else if (lang === 'en' && this.selectedVoice().lang !== 'en') {
      this.selectedVoiceId.set('en-IN-PrabhatNeural');
    }
  }

  protected formatRate(val: number): string {
    return `${val >= 0 ? '+' : ''}${val}%`;
  }

  protected formatPitch(val: number): string {
    return `${val >= 0 ? '+' : ''}${val}Hz`;
  }

  protected async generateAndPlay(): Promise<void> {
    const prompt = this.text().trim();
    if (!prompt) {
      this.errorMsg.set('Enter some dialogue text first.');
      return;
    }

    this.isGenerating.set(true);
    this.errorMsg.set(null);
    this.statusMsg.set(
      `Generating ${this.selectedVoice().label} • ${this.selectedEmotion().label}...`,
    );

    try {
      const res = await fetch(PREVIEW_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: prompt,
          voice: this.selectedVoiceId(),
          emotion: this.selectedEmotionId(),
          rate: this.formatRate(this.ratePct()),
          pitch: this.formatPitch(this.pitchHz()),
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Server returned HTTP ${res.status}`);
      }

      const blob = await res.blob();
      this.revokeObjectUrl();
      const url = URL.createObjectURL(blob);
      this.currentObjectUrl = url;
      this.previewAudioUrl.set(url);
      this.statusMsg.set(
        `Ready! ${this.selectedVoice().label} (${this.formatRate(this.ratePct())}, ${this.formatPitch(this.pitchHz())})`,
      );

      setTimeout(() => {
        const audio = this.previewAudioRef?.nativeElement;
        if (audio) {
          audio.currentTime = 0;
          audio.play().catch(() => {});
        }
      }, 20);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach TTS server.';
      this.errorMsg.set(
        `${msg} Make sure "npm run recorder" is running on port 4300.`,
      );
      this.statusMsg.set(null);
    } finally {
      this.isGenerating.set(false);
    }
  }

  protected async loadManifest(lang: 'en' | 'hi'): Promise<void> {
    this.storyLang.set(lang);
    this.activeBeatId.set(null);
    this.loadDialogueEditor(lang);
    try {
      const url =
        lang === 'hi'
          ? '/audio/container-water-hi.manifest.json'
          : '/audio/container-water-en.manifest.json';
      const res = await fetch(url);
      if (!res.ok) {
        this.manifest.set(null);
        return;
      }
      const data = (await res.json()) as VoiceManifest;
      this.manifest.set(data);
    } catch {
      this.manifest.set(null);
    }
  }

  protected async loadDialogueEditor(lang: 'en' | 'hi'): Promise<void> {
    this.editorError.set(null);
    this.editorStatus.set(null);
    this.editorDirty.set(false);
    try {
      const res = await fetch(`${DIALOGUE_API}/${lang}`);
      if (!res.ok) {
        this.editorScript.set(null);
        return;
      }
      const data = (await res.json()) as DialogueScript;
      this.editorScript.set(data);
    } catch {
      // Recorder server may not be running; keep editor empty with friendly hint
      this.editorScript.set(null);
    }
  }

  protected updateEditorLine<K extends keyof DialogueLine>(
    index: number,
    key: K,
    value: DialogueLine[K],
  ): void {
    const cur = this.editorScript();
    if (!cur) return;
    const lines = cur.lines.map((line, i) =>
      i === index ? { ...line, [key]: value } : line,
    );
    this.editorScript.set({ ...cur, lines });
    this.editorDirty.set(true);
  }

  protected setAllSpeakersVoice(voiceId: string): void {
    const cur = this.editorScript();
    if (!cur) return;
    this.editorScript.set({
      ...cur,
      voices: {
        ...cur.voices,
        edge: { L: voiceId, R: voiceId, narrator: voiceId },
      },
    });
    this.editorDirty.set(true);
  }

  protected async previewEditorLine(line: DialogueLine): Promise<void> {
    const cur = this.editorScript();
    const voice =
      cur?.voices?.edge?.[line.speaker] ||
      cur?.voices?.edge?.['narrator'] ||
      this.selectedVoiceId();
    this.selectedVoiceId.set(voice);
    this.text.set(line.text);
    const em = this.emotions.find((e) => e.id === line.emotion) ?? this.emotions[0];
    this.selectedEmotionId.set(em.id);
    this.ratePct.set(em.ratePct);
    this.pitchHz.set(em.pitchHz);
    await this.generateAndPlay();
  }

  protected async saveDialogueScript(regenerateAfter = false): Promise<void> {
    const cur = this.editorScript();
    if (!cur || this.editorBusy()) return;

    this.editorBusy.set(true);
    this.editorError.set(null);
    this.editorStatus.set(`Saving scripts/dialogue/container-water-${cur.language}.json...`);

    try {
      const saveRes = await fetch(`${DIALOGUE_API}/${cur.language}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cur),
      });
      if (!saveRes.ok) {
        const body = await saveRes.json().catch(() => ({}));
        throw new Error(body.error || `Save failed (HTTP ${saveRes.status})`);
      }
      this.editorDirty.set(false);

      if (regenerateAfter) {
        this.editorStatus.set(
          `Saved! Regenerating ${cur.language.toUpperCase()} MP3 with edge-tts (takes ~40-60s)...`,
        );
        const genRes = await fetch(`${DIALOGUE_API}/${cur.language}/generate`, {
          method: 'POST',
        });
        if (!genRes.ok) {
          const body = await genRes.json().catch(() => ({}));
          throw new Error(body.error || `Generate failed (HTTP ${genRes.status})`);
        }
        await this.loadManifest(cur.language);
        // Bust audio cache so <audio> plays the freshly regenerated MP3
        const audio = this.storyAudioRef?.nativeElement;
        if (audio) {
          audio.load();
        }
        this.editorStatus.set(
          `Saved & regenerated public/audio/container-water-${cur.language}.mp3!`,
        );
      } else {
        this.editorStatus.set(
          `Saved scripts/dialogue/container-water-${cur.language}.json!`,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach recorder server.';
      this.editorError.set(
        `${msg} Make sure "npm run recorder" is running on port 4300.`,
      );
      this.editorStatus.set(null);
    } finally {
      this.editorBusy.set(false);
    }
  }

  protected playStoryBeat(line: ManifestLine): void {
    this.clearStopTimer();
    this.activeBeatId.set(line.beatId);

    // Reflect speaker's emotion on the doodle character preview too
    const em = this.emotions.find((e) => e.id === line.emotion);
    if (em) {
      this.selectedEmotionId.set(em.id);
    }

    const audio = this.storyAudioRef?.nativeElement;
    if (!audio) return;
    audio.currentTime = Math.max(0, line.startSec);
    audio.play().catch(() => {});

    const durationMs = Math.max(500, Math.round(line.durationSec * 1000) + 180);
    this.stopAtTimer = setTimeout(() => {
      audio.pause();
      if (this.activeBeatId() === line.beatId) {
        this.activeBeatId.set(null);
      }
    }, durationMs);
  }

  protected formatClock(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  private revokeObjectUrl(): void {
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
  }

  private clearStopTimer(): void {
    if (this.stopAtTimer !== null) {
      clearTimeout(this.stopAtTimer);
      this.stopAtTimer = null;
    }
  }
}
