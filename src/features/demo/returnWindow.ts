export const returnWindowMs = 5 * 60 * 1000;

// The OS can suspend timers. Recheck elapsed time before showing the session.
export class ReturnWindow {
  private leftAt?: number;

  leave(now: number) {
    this.leftAt ??= now;
  }

  resume(now: number) {
    const start = this.leftAt;
    this.leftAt = undefined;
    return start === undefined || (now >= start && now - start < returnWindowMs);
  }
}
