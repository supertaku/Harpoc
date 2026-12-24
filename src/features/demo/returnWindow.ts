export const returnWindowMs = 5 * 60 * 1000;

// The OS can suspend timers. Recheck elapsed time before showing the session.
export class ReturnWindow {
  private leftAt?: number;
  private limit = returnWindowMs;

  leave(now: number, limit = returnWindowMs) {
    if (this.leftAt !== undefined) return;
    this.leftAt = now;
    this.limit = limit;
  }

  resume(now: number) {
    const start = this.leftAt;
    this.leftAt = undefined;
    return start === undefined || (now >= start && now - start < this.limit);
  }
}
