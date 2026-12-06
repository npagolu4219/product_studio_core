import { Injectable, signal } from '@angular/core';

/**
 * Tells people when a change couldn't be saved to the server (and was undone), or when the app couldn't load
 * its data. Shown by the shell. Has no dependencies, so any data service can use it.
 */
@Injectable({ providedIn: 'root' })
export class SyncNoticeService {
  /** A save that failed and was rolled back. Clears itself after a while. */
  readonly saveError = signal<string | null>(null);
  /** Loading the workspace failed: the app has no server data until it's reloaded. */
  readonly loadError = signal<string | null>(null);
  private timer = 0;

  failed(what: string, err: unknown): void {
    const reason = err instanceof Error ? err.message : 'Unknown error';
    this.saveError.set(`Couldn’t save ${what}. ${reason} Your change was undone.`);
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.saveError.set(null), 8000);
  }

  dismiss(): void {
    this.saveError.set(null);
  }
}
