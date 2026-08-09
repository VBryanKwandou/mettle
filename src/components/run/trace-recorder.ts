export type TraceEvent = {
  t: number;
  kind: string;
  meta: Record<string, unknown>;
};

/**
 * Records the shape of a sitting, not its contents. No keystroke text is kept —
 * only timing, magnitude and kind — which is enough to distinguish work that was
 * built up from work that arrived whole, without turning the editor into a
 * surveillance tool.
 */
export class TraceRecorder {
  private events: TraceEvent[] = [];
  private started = Date.now();

  reset() {
    this.events = [];
    this.started = Date.now();
  }

  push(kind: string, meta: Record<string, unknown> = {}) {
    this.events.push({ t: Date.now() - this.started, kind, meta });
  }

  count() {
    return this.events.length;
  }

  all() {
    return this.events;
  }

  /**
   * A compressed view for the grader. Raw events stay client-side; the digest of
   * this summary is what gets committed on chain.
   */
  summary() {
    const pastes = this.events.filter((e) => e.kind === "paste");
    const edits = this.events.filter((e) => e.kind === "edit");
    const focusLosses = this.events.filter((e) => e.kind === "focus_lost").length;

    const pastedChars = pastes.reduce(
      (n, e) => n + (typeof e.meta.size === "number" ? e.meta.size : 0),
      0,
    );
    const typedChars = edits.reduce(
      (n, e) => n + Math.max(0, typeof e.meta.delta === "number" ? e.meta.delta : 0),
      0,
    );

    const durationMs = this.events.length
      ? this.events[this.events.length - 1].t
      : 0;

    // Bursts of editing separated by pauses longer than 20 seconds. A solution
    // that arrived in one burst reads very differently from one built in six.
    const gaps: number[] = [];
    for (let i = 1; i < edits.length; i++) {
      gaps.push(edits[i].t - edits[i - 1].t);
    }
    const bursts = gaps.filter((g) => g > 20_000).length + (edits.length ? 1 : 0);

    return {
      durationMs,
      eventCount: this.events.length,
      editCount: edits.length,
      pasteCount: pastes.length,
      pastedChars,
      typedChars,
      pasteRatio: typedChars + pastedChars > 0
        ? Number((pastedChars / (typedChars + pastedChars)).toFixed(3))
        : 0,
      focusLosses,
      bursts,
      medianGapMs: median(gaps),
    };
  }
}

function median(xs: number[]) {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}
