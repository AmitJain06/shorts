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
  DoodleCharacterComponent,
} from '../../components/doodle-character/doodle-character';
import {
  EMOTION_PRESETS,
  VoiceEmotionId,
} from '../voice-lab/voice-lab';

interface StoryDialogueLine {
  beatId: string;
  startSec: number;
  endSec: number;
  speaker: string;
  emotion: VoiceEmotionId;
  text: string;
}

interface StoryScript {
  id: string;
  title: string;
  language: 'hi' | 'en';
  totalDurationSec: number;
  output: string;
  voices: {
    edge: Record<string, string>;
    gemini: Record<string, string>;
  };
  lines: StoryDialogueLine[];
}

export type StorySlugId = 'v2-hi' | 'hi' | 'en';
export type StoryTtsEngine = 'elevenlabs' | 'edge';

interface ElevenLabsVoiceItem {
  voice_id: string;
  name: string;
  category: string;
  labels: Record<string, string>;
  preview_url: string | null;
}

const DIALOGUE_API = 'http://localhost:4300/api/dialogue';
const PREVIEW_API = 'http://localhost:4300/api/tts/preview';
const ELEVEN_API = 'http://localhost:4300/api/elevenlabs';

export const ELEVEN_V3_TAGS: readonly string[] = [
  '[excited]',
  '[cheerfully]',
  '[curious]',
  '[gasps]',
  '[confident]',
  '[panicked]',
  '[rushed]',
  '[sad]',
  '[sighs]',
  '[laughs]',
  '[whispers]',
  '[pause]',
];

@Component({
  selector: 'app-story-writer',
  imports: [RouterLink, DoodleCharacterComponent],
  templateUrl: './story-writer.html',
  styleUrl: './story-writer.scss',
})
export class StoryWriterComponent implements OnDestroy {
  @ViewChild('lineAudioEl') private lineAudioRef?: ElementRef<HTMLAudioElement>;

  protected readonly emotions = EMOTION_PRESETS;
  protected readonly v3Tags = ELEVEN_V3_TAGS;
  protected readonly lang = signal<StorySlugId>('v2-hi');
  protected readonly script = signal<StoryScript | null>(null);
  protected readonly selectedIndex = signal<number>(0);
  protected readonly viewMode = signal<'edit' | 'read'>('edit');

  // Engine & ElevenLabs state
  protected readonly engine = signal<StoryTtsEngine>('elevenlabs');
  protected readonly elevenConfigured = signal<boolean>(false);
  protected readonly elevenMaskedKey = signal<string | null>(null);
  protected readonly elevenKeyInput = signal<string>('');
  protected readonly elevenVoiceId = signal<string>('d0grukerEzs069eKIauC');
  protected readonly elevenModelId = signal<string>('eleven_v3');
  protected readonly elevenVoices = signal<ElevenLabsVoiceItem[]>([]);
  protected readonly isLoadingVoices = signal<boolean>(false);

  protected readonly isSaving = signal(false);
  protected readonly isCheckingVoice = signal(false);
  protected readonly isGeneratingFull = signal(false);
  protected readonly isSpeaking = signal(false);
  protected readonly dirty = signal(false);
  protected readonly statusMsg = signal<string | null>(null);
  protected readonly errorMsg = signal<string | null>(null);
  protected readonly previewUrl = signal<string | null>(null);
  protected readonly usingFallbackManifest = signal(false);

  protected readonly activeLine = computed<StoryDialogueLine | null>(() => {
    const s = this.script();
    if (!s || s.lines.length === 0) return null;
    const idx = Math.max(0, Math.min(s.lines.length - 1, this.selectedIndex()));
    return s.lines[idx];
  });

  protected readonly activeEmotion = computed(() => {
    const id = this.activeLine()?.emotion ?? 'neutral';
    return this.emotions.find((e) => e.id === id) ?? this.emotions[0];
  });

  protected readonly totalWords = computed(() => {
    const s = this.script();
    if (!s) return 0;
    return s.lines.reduce(
      (sum, l) => sum + (l.text.trim() ? l.text.trim().split(/\s+/).length : 0),
      0,
    );
  });

  private currentObjectUrl: string | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadStory('v2-hi');
      this.loadElevenStatus();
    }
  }

  protected async loadElevenStatus(): Promise<void> {
    try {
      const res = await fetch(`${ELEVEN_API}/status`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        configured: boolean;
        maskedKey: string | null;
        defaultVoiceId: string;
        defaultModelId: string;
      };
      this.elevenConfigured.set(data.configured);
      this.elevenMaskedKey.set(data.maskedKey);
      if (data.defaultVoiceId) this.elevenVoiceId.set(data.defaultVoiceId);
      if (data.defaultModelId) this.elevenModelId.set(data.defaultModelId);
      if (data.configured) {
        this.loadElevenVoices();
      }
    } catch {
      // Recorder server not running yet
    }
  }

  protected async saveElevenConfig(): Promise<void> {
    this.errorMsg.set(null);
    try {
      const res = await fetch(`${ELEVEN_API}/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: this.elevenKeyInput().trim() || undefined,
          defaultVoiceId: this.elevenVoiceId().trim(),
          defaultModelId: this.elevenModelId().trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      this.elevenConfigured.set(Boolean(data.configured));
      this.elevenMaskedKey.set(data.maskedKey || null);
      this.elevenKeyInput.set('');
      this.statusMsg.set('Saved ElevenLabs configuration to .env!');
      if (data.configured) {
        await this.loadElevenVoices();
      }
    } catch (err) {
      this.errorMsg.set(
        err instanceof Error ? err.message : 'Failed to save ElevenLabs config.',
      );
    }
  }

  protected async loadElevenVoices(): Promise<void> {
    this.isLoadingVoices.set(true);
    try {
      const res = await fetch(`${ELEVEN_API}/voices`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (Array.isArray(data.voices)) {
        this.elevenVoices.set(data.voices);
      }
    } catch (err) {
      this.errorMsg.set(
        err instanceof Error ? err.message : 'Could not fetch ElevenLabs voices.',
      );
    } finally {
      this.isLoadingVoices.set(false);
    }
  }

  protected insertAudioTag(tag: string): void {
    const line = this.activeLine();
    if (!line) return;
    const trimmed = line.text.trim();
    const next = trimmed ? `${tag} ${trimmed}` : `${tag} `;
    this.updateActiveField('text', next);
  }

  ngOnDestroy(): void {
    this.revokeObjectUrl();
  }

  protected async loadStory(slug: StorySlugId): Promise<void> {
    this.lang.set(slug);
    this.selectedIndex.set(0);
    this.dirty.set(false);
    this.errorMsg.set(null);
    this.statusMsg.set(null);
    this.usingFallbackManifest.set(false);

    // Try live editable JSON from recorder server first
    try {
      const res = await fetch(`${DIALOGUE_API}/${slug}`);
      if (res.ok) {
        const data = (await res.json()) as StoryScript;
        this.script.set(data);
        return;
      }
    } catch {
      // Fall through to static manifest so user can always view & edit their story
    }

    try {
      const mfRes = await fetch(`/audio/container-water-${slug}.manifest.json`);
      if (mfRes.ok) {
        const mf = (await mfRes.json()) as {
          id: string;
          language: 'hi' | 'en';
          totalDurationSec: number;
          audioFile: string;
          lines: Array<{
            beatId: string;
            startSec: number;
            endSec: number;
            speaker: string;
            emotion: VoiceEmotionId;
            text: string;
          }>;
        };
        const isHi = slug !== 'en';
        const voice = isHi ? 'hi-IN-MadhurNeural' : 'en-IN-PrabhatNeural';
        this.script.set({
          id: mf.id,
          title:
            slug === 'v2-hi'
              ? 'LeetCode 11: Container With Most Water (Story V2 — Hinglish)'
              : isHi
                ? 'LeetCode 11: Container With Most Water (Story V1 — Hinglish)'
                : 'LeetCode 11: Container With Most Water (English)',
          language: isHi ? 'hi' : 'en',
          totalDurationSec: mf.totalDurationSec,
          output: mf.audioFile,
          voices: {
            edge: { L: voice, R: voice, narrator: voice },
            gemini: { L: 'Puck', R: 'Kore', narrator: 'Puck' },
          },
          lines: mf.lines.map((l) => ({
            beatId: l.beatId,
            startSec: l.startSec,
            endSec: l.endSec,
            speaker: l.speaker,
            emotion: l.emotion,
            text: l.text,
          })),
        });
        this.usingFallbackManifest.set(true);
        return;
      }
    } catch {
      // Ignore
    }

    this.script.set(null);
    this.errorMsg.set(`Could not load story for '${slug}'.`);
  }

  protected selectLine(index: number): void {
    const s = this.script();
    if (!s) return;
    this.selectedIndex.set(Math.max(0, Math.min(s.lines.length - 1, index)));
    this.errorMsg.set(null);
    this.statusMsg.set(null);
  }

  protected stepLine(delta: -1 | 1): void {
    this.selectLine(this.selectedIndex() + delta);
  }

  protected updateActiveField<K extends keyof StoryDialogueLine>(
    key: K,
    value: StoryDialogueLine[K],
  ): void {
    const s = this.script();
    const idx = this.selectedIndex();
    if (!s || !s.lines[idx]) return;
    const lines = s.lines.map((l, i) => (i === idx ? { ...l, [key]: value } : l));
    this.script.set({ ...s, lines });
    this.dirty.set(true);
  }

  protected addDialogueAfter(): void {
    const s = this.script();
    if (!s) return;
    const idx = this.selectedIndex();
    const cur = s.lines[idx];
    const startSec = cur ? +(cur.endSec + 0.3).toFixed(1) : 0.2;
    const endSec = +(startSec + 4.5).toFixed(1);
    const next: StoryDialogueLine = {
      beatId: `dialogue-${s.lines.length + 1}`,
      startSec,
      endSec,
      speaker: cur?.speaker ?? 'L',
      emotion: 'confident',
      text: '',
    };
    const lines = [...s.lines];
    lines.splice(idx + 1, 0, next);
    this.script.set({
      ...s,
      totalDurationSec: Math.max(s.totalDurationSec, Math.ceil(endSec + 0.5)),
      lines,
    });
    this.selectedIndex.set(idx + 1);
    this.dirty.set(true);
    this.statusMsg.set(`Added new dialogue #${idx + 2}.`);
  }

  protected deleteActiveDialogue(): void {
    const s = this.script();
    if (!s || s.lines.length <= 1) return;
    const idx = this.selectedIndex();
    const lines = s.lines.filter((_, i) => i !== idx);
    this.script.set({ ...s, lines });
    this.selectedIndex.set(Math.max(0, Math.min(lines.length - 1, idx)));
    this.dirty.set(true);
    this.statusMsg.set('Dialogue removed.');
  }

  protected autoFitActiveSlot(): void {
    const line = this.activeLine();
    if (!line) return;
    const words = line.text.trim() ? line.text.trim().split(/\s+/).length : 4;
    const est = Math.max(2.5, +(words / 2.2 + 0.6).toFixed(1));
    this.updateActiveField('endSec', +(line.startSec + est).toFixed(1));
    this.statusMsg.set(`Auto-fitted slot to ${est.toFixed(1)}s for ${words} words.`);
  }

  protected pacingInfo(line: StoryDialogueLine): {
    label: string;
    level: 'ok' | 'warn' | 'long';
  } {
    const slot = Math.max(0.1, line.endSec - line.startSec);
    const words = line.text.trim() ? line.text.trim().split(/\s+/).length : 0;
    const wps = words / slot;
    if (wps > 2.9) return { label: `Too fast (${wps.toFixed(1)} w/s)`, level: 'long' };
    if (wps > 2.3) return { label: `Tight (${wps.toFixed(1)} w/s)`, level: 'warn' };
    return { label: `${slot.toFixed(1)}s • Good pace`, level: 'ok' };
  }

  protected async checkActiveWithMadhur(): Promise<void> {
    const line = this.activeLine();
    if (!line || !line.text.trim()) {
      this.errorMsg.set('Write some dialogue text before checking voice.');
      return;
    }

    const s = this.script();
    const idx = this.selectedIndex();
    const useEleven = this.engine() === 'elevenlabs';

    this.isCheckingVoice.set(true);
    this.errorMsg.set(null);

    try {
      let res: Response;
      if (useEleven) {
        const prevText = idx > 0 ? s?.lines[idx - 1]?.text : undefined;
        const nextText =
          s && idx < s.lines.length - 1 ? s.lines[idx + 1]?.text : undefined;
        this.statusMsg.set(
          `Generating ElevenLabs (${this.elevenModelId()}) preview [${line.emotion}]...`,
        );
        res = await fetch(`${ELEVEN_API}/preview`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: line.text,
            voiceId: this.elevenVoiceId(),
            modelId: this.elevenModelId(),
            emotion: line.emotion,
            autoTag: true,
            previousText: prevText,
            nextText,
            apiKey: this.elevenKeyInput().trim() || undefined,
          }),
        });
      } else {
        const voice =
          this.lang() !== 'en'
            ? 'hi-IN-MadhurNeural'
            : s?.voices?.edge?.[line.speaker] || 'en-IN-PrabhatNeural';
        const em = this.activeEmotion();
        this.statusMsg.set(`Generating Edge-TTS preview with ${voice} (${line.emotion})...`);
        res = await fetch(PREVIEW_API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: line.text,
            voice,
            emotion: line.emotion,
            rate: `${em.ratePct >= 0 ? '+' : ''}${em.ratePct}%`,
            pitch: `${em.pitchHz >= 0 ? '+' : ''}${em.pitchHz}Hz`,
          }),
        });
      }

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      const blob = await res.blob();
      this.revokeObjectUrl();
      const url = URL.createObjectURL(blob);
      this.currentObjectUrl = url;
      this.previewUrl.set(url);
      this.statusMsg.set(
        `Playing dialogue #${idx + 1} via ${useEleven ? 'ElevenLabs' : 'Edge-TTS'}.`,
      );

      setTimeout(() => {
        const audio = this.lineAudioRef?.nativeElement;
        if (audio) {
          audio.currentTime = 0;
          audio.play().catch(() => {});
        }
      }, 20);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach TTS server.';
      this.errorMsg.set(`${msg} Make sure "npm run recorder" is running on port 4300.`);
      this.statusMsg.set(null);
    } finally {
      this.isCheckingVoice.set(false);
    }
  }

  protected async saveStory(alsoRegenerateMp3 = false): Promise<void> {
    const s = this.script();
    if (!s || this.isSaving()) return;

    const slug = this.lang();
    this.isSaving.set(true);
    if (alsoRegenerateMp3) {
      this.isGeneratingFull.set(true);
    }
    this.errorMsg.set(null);
    this.statusMsg.set(
      `Saving dialogue #${this.selectedIndex() + 1} to scripts/dialogue/container-water-${slug}.json...`,
    );

    try {
      const saveRes = await fetch(`${DIALOGUE_API}/${slug}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(s),
      });
      if (!saveRes.ok) {
        const body = await saveRes.json().catch(() => ({}));
        throw new Error(body.error || `Save failed (HTTP ${saveRes.status})`);
      }
      this.dirty.set(false);
      this.usingFallbackManifest.set(false);

      if (alsoRegenerateMp3) {
        const chosenEngine = this.engine();
        this.statusMsg.set(
          `Saved! Rebuilding full ${slug.toUpperCase()} MP3 with ${chosenEngine === 'elevenlabs' ? 'ElevenLabs (' + this.elevenModelId() + ')' : 'Edge-TTS (Madhur)'}...`,
        );
        const genRes = await fetch(`${DIALOGUE_API}/${slug}/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            engine: chosenEngine,
            voiceId: chosenEngine === 'elevenlabs' ? this.elevenVoiceId() : undefined,
            modelId: chosenEngine === 'elevenlabs' ? this.elevenModelId() : undefined,
          }),
        });
        if (!genRes.ok) {
          const body = await genRes.json().catch(() => ({}));
          throw new Error(body.error || `Generate failed (HTTP ${genRes.status})`);
        }
        this.statusMsg.set(
          `Saved & rebuilt public/audio/container-water-${slug}.mp3!`,
        );
      } else {
        this.statusMsg.set(
          `Saved dialogue #${this.selectedIndex() + 1} (all ${s.lines.length} lines updated on disk).`,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach recorder server.';
      this.errorMsg.set(`${msg} Start "npm run recorder" to save directly to disk.`);
      this.statusMsg.set(null);
    } finally {
      this.isSaving.set(false);
      this.isGeneratingFull.set(false);
    }
  }

  protected downloadJson(): void {
    const s = this.script();
    if (!s) return;
    const blob = new Blob([JSON.stringify(s, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `container-water-${s.language}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  private revokeObjectUrl(): void {
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
  }
}
