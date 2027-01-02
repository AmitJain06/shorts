import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

export type AgentFileId = 'agent' | 'story-writer' | 'dialog-creator';
export type LlmProviderId = 'gemini' | 'openai' | 'ollama';

interface AgentFileEntry {
  id: AgentFileId;
  label: string;
  relPath: string;
  content: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  agentId: 'story-writer' | 'dialog-creator';
  content: string;
}

const AGENTS_API = 'http://localhost:4300/api/agents';
const LLM_CHAT_API = 'http://localhost:4300/api/llm/chat';
const DIALOGUE_API = 'http://localhost:4300/api/dialogue';

const DEFAULT_MODELS: Record<LlmProviderId, string> = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4o-mini',
  ollama: 'llama3.2',
};

@Component({
  selector: 'app-agent-studio',
  imports: [RouterLink],
  templateUrl: './agent-studio.html',
  styleUrl: './agent-studio.scss',
})
export class AgentStudioComponent {
  protected readonly activeAgent = signal<'story-writer' | 'dialog-creator'>('story-writer');
  protected readonly provider = signal<LlmProviderId>('gemini');
  protected readonly model = signal<string>(DEFAULT_MODELS.gemini);
  protected readonly apiKey = signal<string>('');
  protected readonly envHasGemini = signal(false);
  protected readonly envHasOpenAi = signal(false);

  protected readonly promptInput = signal<string>(
    'Create a 115s YouTube Short story for LeetCode 11 (Container With Most Water) with a killer 2-second Google interview hook.',
  );
  protected readonly messages = signal<ChatMessage[]>([]);
  protected readonly isSending = signal(false);
  protected readonly chatStatus = signal<string | null>(null);
  protected readonly chatError = signal<string | null>(null);

  // Server-side Agent File Editor state
  protected readonly agentFiles = signal<AgentFileEntry[]>([]);
  protected readonly selectedFileId = signal<AgentFileId>('story-writer');
  protected readonly fileDraft = signal<string>('');
  protected readonly fileDirty = signal(false);
  protected readonly fileBusy = signal(false);
  protected readonly fileStatus = signal<string | null>(null);
  protected readonly fileError = signal<string | null>(null);

  protected readonly selectedFile = computed(
    () =>
      this.agentFiles().find((f) => f.id === this.selectedFileId()) ?? null,
  );

  protected readonly latestAssistantReply = computed(() => {
    const list = this.messages();
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].role === 'assistant') return list[i];
    }
    return null;
  });

  protected readonly hasExtractedJson = computed(() => {
    const reply = this.latestAssistantReply()?.content ?? '';
    return this.extractJsonBlock(reply) !== null;
  });

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadAgentFiles();
    }
  }

  protected setProvider(p: LlmProviderId): void {
    this.provider.set(p);
    this.model.set(DEFAULT_MODELS[p]);
  }

  protected switchChatAgent(agent: 'story-writer' | 'dialog-creator'): void {
    this.activeAgent.set(agent);
    this.selectedFileId.set(agent);
    const match = this.agentFiles().find((f) => f.id === agent);
    if (match) {
      this.fileDraft.set(match.content);
      this.fileDirty.set(false);
    }
  }

  protected clearChat(): void {
    this.messages.set([]);
    this.chatError.set(null);
    this.chatStatus.set(null);
  }

  protected async loadAgentFiles(): Promise<void> {
    this.fileError.set(null);
    try {
      const res = await fetch(AGENTS_API);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        files: AgentFileEntry[];
        envKeys?: { gemini?: boolean; openai?: boolean };
      };
      this.agentFiles.set(data.files);
      this.envHasGemini.set(Boolean(data.envKeys?.gemini));
      this.envHasOpenAi.set(Boolean(data.envKeys?.openai));

      const target =
        data.files.find((f) => f.id === this.selectedFileId()) ?? data.files[0];
      if (target) {
        this.selectedFileId.set(target.id);
        this.fileDraft.set(target.content);
        this.fileDirty.set(false);
      }
    } catch {
      this.fileError.set(
        'Start "npm run recorder" on port 4300 to load & save server-side agent files.',
      );
    }
  }

  protected selectAgentFile(id: AgentFileId): void {
    this.selectedFileId.set(id);
    const found = this.agentFiles().find((f) => f.id === id);
    this.fileDraft.set(found?.content ?? '');
    this.fileDirty.set(false);
    this.fileStatus.set(null);
    this.fileError.set(null);
  }

  protected onDraftInput(value: string): void {
    this.fileDraft.set(value);
    this.fileDirty.set(true);
  }

  protected async saveSelectedAgentFile(): Promise<void> {
    const file = this.selectedFile();
    if (!file || this.fileBusy()) return;

    this.fileBusy.set(true);
    this.fileError.set(null);
    this.fileStatus.set(`Saving ${file.relPath}...`);
    try {
      const res = await fetch(`${AGENTS_API}/${file.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: this.fileDraft() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);

      this.agentFiles.update((list) =>
        list.map((f) =>
          f.id === file.id ? { ...f, content: this.fileDraft() } : f,
        ),
      );
      this.fileDirty.set(false);
      this.fileStatus.set(`Saved ${file.relPath}! Next LLM call uses updated rules.`);
    } catch (err) {
      this.fileError.set(
        err instanceof Error ? err.message : 'Failed to save agent file.',
      );
      this.fileStatus.set(null);
    } finally {
      this.fileBusy.set(false);
    }
  }

  protected async sendPrompt(overridePrompt?: string): Promise<void> {
    const prompt = (overridePrompt ?? this.promptInput()).trim();
    if (!prompt || this.isSending()) return;

    const agentId = this.activeAgent();
    const userMsg: ChatMessage = { role: 'user', agentId, content: prompt };
    const nextHistory = [...this.messages(), userMsg];
    this.messages.set(nextHistory);
    if (!overridePrompt) {
      this.promptInput.set('');
    }

    this.isSending.set(true);
    this.chatError.set(null);
    this.chatStatus.set(`Calling ${agentId} via ${this.provider()} (${this.model()})...`);

    try {
      const res = await fetch(LLM_CHAT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId,
          provider: this.provider(),
          model: this.model(),
          apiKey: this.apiKey().trim() || undefined,
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      this.messages.update((list) => [
        ...list,
        { role: 'assistant', agentId, content: data.reply },
      ]);
      this.chatStatus.set(`Response received from ${data.provider} (${data.model}).`);
    } catch (err) {
      this.chatError.set(
        err instanceof Error ? err.message : 'Unable to reach LLM endpoint.',
      );
      this.chatStatus.set(null);
    } finally {
      this.isSending.set(false);
    }
  }

  protected async handoffToDialogCreator(): Promise<void> {
    const last = this.latestAssistantReply();
    if (!last || this.isSending()) return;

    this.switchChatAgent('dialog-creator');
    await this.sendPrompt(
      'Convert the approved story blueprint above into the exact Hinglish dialogue JSON (hi-IN-MadhurNeural only, English tech terms & numbers, 2.0-2.3 words/sec pacing). Output a single ```json ... ``` block.',
    );
  }

  protected async saveExtractedDialogJson(lang: 'hi' | 'en' = 'hi'): Promise<void> {
    const reply = this.latestAssistantReply()?.content ?? '';
    const parsed = this.extractJsonBlock(reply);
    if (!parsed) {
      this.chatError.set('No valid JSON dialogue block found in the latest reply.');
      return;
    }

    this.chatError.set(null);
    this.chatStatus.set(`Saving scripts/dialogue/container-water-${lang}.json...`);
    try {
      const res = await fetch(`${DIALOGUE_API}/${lang}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      this.chatStatus.set(
        `Saved to scripts/dialogue/container-water-${lang}.json! Open Story Writer to review or build MP3.`,
      );
    } catch (err) {
      this.chatError.set(
        err instanceof Error ? err.message : 'Failed to save dialogue JSON.',
      );
      this.chatStatus.set(null);
    }
  }

  private extractJsonBlock(text: string): Record<string, unknown> | null {
    const fenceMatch = text.match(/```json\s*([\s\S]*?)```/i);
    const candidate = fenceMatch ? fenceMatch[1].trim() : text.trim();
    try {
      const parsed = JSON.parse(candidate) as Record<string, unknown>;
      if (parsed && Array.isArray(parsed['lines'])) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }
}
