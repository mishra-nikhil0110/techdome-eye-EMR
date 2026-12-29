import { ApiRequestError } from '@/lib/api-client';

export type SaveStatus =
  | { readonly state: 'idle' | 'saving' | 'offline' }
  | { readonly state: 'saved'; readonly at: Date }
  | { readonly state: 'failed'; readonly message: string };

type Save<T> = (value: T, version: number) => Promise<number>;

const SAVE_DELAY_MS = 600;
const RETRY_DELAY_MS = 3_000;

const isTemporary = (error: unknown): boolean =>
  !(error instanceof ApiRequestError) || ['UNREACHABLE', 'INTERNAL_ERROR'].includes(error.code);

export class AutoSaver<T> {
  private pending: { readonly value: T } | undefined;
  private running: Promise<void> | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly save: Save<T>,
    private version: number,
    private readonly onStatus: (status: SaveStatus) => void,
  ) {}

  get hasUnsavedChanges(): boolean {
    return this.pending !== undefined || this.running !== undefined;
  }

  queue(value: T): void {
    this.pending = { value };
    this.onStatus({ state: 'saving' });
    this.schedule(SAVE_DELAY_MS);
  }

  async flush(): Promise<boolean> {
    clearTimeout(this.timer);
    await this.running;
    if (this.pending) {
      await this.start();
    }
    return !this.hasUnsavedChanges;
  }

  private schedule(delayMs: number): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (!this.running) {
        void this.start();
      }
    }, delayMs);
  }

  private start(): Promise<void> {
    this.running = this.saveNext().finally(() => {
      this.running = undefined;
    });
    return this.running;
  }

  private async saveNext(): Promise<void> {
    while (this.pending) {
      const attempt = this.pending;
      this.pending = undefined;
      try {
        this.version = await this.save(attempt.value, this.version);
        this.onStatus(this.hasPending() ? { state: 'saving' } : { state: 'saved', at: new Date() });
      } catch (error) {
        this.pending ??= attempt;
        this.handleFailure(error);
        return;
      }
    }
  }

  private hasPending(): boolean {
    return this.pending !== undefined;
  }

  private handleFailure(error: unknown): void {
    if (isTemporary(error)) {
      this.onStatus({ state: 'offline' });
      this.schedule(RETRY_DELAY_MS);
      return;
    }
    const message = error instanceof Error ? error.message : 'Not saved';
    this.onStatus({ state: 'failed', message });
  }
}
