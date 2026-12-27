import { Animated, Easing } from 'react-native';
import type { Vector2 } from '../../contracts/world';
import type { Trip } from './maps/board';
import { facing, type Step } from './steps';

/** Where somebody is at this moment, worked out from the clock. Asking Android for it on every frame kept the whole app busy. */
export class Agent {
  // Up and about, or in a scene, so nobody else should call them away.
  busy = false;
  // Somebody is on their way with a present, so they stay.
  expecting = false;
  private leg?: { to: Vector2; since: number; ms: number; easing: (part: number) => number };
  constructor(private at: Vector2) {}
  get point(): Vector2 {
    if (!this.leg) return this.at;
    const { to, since, ms, easing } = this.leg;
    const part = easing(Math.min(1, (Date.now() - since) / ms));
    return { x: this.at.x + (to.x - this.at.x) * part, y: this.at.y + (to.y - this.at.y) * part };
  }
  set point(p: Vector2) {
    this.at = p;
    this.leg = undefined;
  }
  glide(to: Vector2, ms: number, easing: (part: number) => number) {
    this.at = this.point;
    this.leg = { to, since: Date.now(), ms: Math.max(1, ms), easing };
  }
}

/** Everybody in one place. Strangers have numbers below zero. */
export class Crowd extends Map<number, Agent> {
  // Called together for a scene. They finish what they are doing and stay at their spots.
  readonly hold = new Set<number>();
  // Reasons to get up that somebody is out for right now.
  readonly outs = new Set<Trip>();
}

/** What somebody does right now. `depth` is how far down the picture they are, in percent: who stands lower is in front. */
export type Playing = { step?: Step; turn: number; depth: number };

/**
 * Plays steps one after another and keeps to the clock, so a whole cast that starts together stays together.
 * It can be held and carries on from the same moment.
 */
export class Player {
  private list: readonly Step[] = [];
  private index = 0;
  private done?: () => void;
  private timer?: ReturnType<typeof setTimeout>;
  private due = 0;
  private left = 0;
  private held = false;
  private turn = 0;
  private anchor: Vector2;
  private width = 1;
  private height = 1;

  constructor(readonly agent: Agent, private readonly offset: Animated.ValueXY, private readonly show: (playing: Playing) => void) {
    this.anchor = agent.point;
  }

  private from(p: Vector2) {
    return { x: (p.x - this.anchor.x) * this.width, y: (p.y - this.anchor.y) * this.height };
  }

  /** Another spot, or another screen size. They stay where they are. */
  fit(anchor: Vector2, width: number, height: number) {
    this.anchor = anchor;
    this.width = width;
    this.height = height;
    const step = this.timer ? this.list[this.index] : undefined;
    this.offset.setValue(this.from(this.agent.point));
    if (step?.to) this.glide(step, Math.max(0, this.due - Date.now()));
  }

  put(p: Vector2) {
    this.agent.point = p;
    this.offset.setValue(this.from(p));
  }

  play(list: readonly Step[], done: () => void) {
    this.halt();
    this.list = list;
    this.index = -1;
    this.done = done;
    this.due = Date.now();
    this.left = 0;
    if (!this.held) this.next();
  }

  /** Stands still right here and forgets the rest. */
  halt() {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.done = undefined;
    this.list = [];
    this.put(this.agent.point);
  }

  hold() {
    if (this.held) return;
    this.held = true;
    if (this.timer) this.left = Math.max(0, this.due - Date.now());
    clearTimeout(this.timer);
    this.timer = undefined;
    this.put(this.agent.point);
  }

  release() {
    if (!this.held) return;
    this.held = false;
    if (!this.done) return;
    this.due = Date.now() + this.left;
    if (this.index < 0) this.next();
    else this.run(this.list[this.index]!);
  }

  private glide({ to, rush }: Step, ms: number) {
    const target = { x: to!.x / 100, y: to!.y / 100 }, easing = rush ? Easing.in(Easing.quad) : Easing.linear;
    this.agent.glide(target, ms, easing);
    Animated.timing(this.offset, { toValue: this.from(target), duration: ms, easing, useNativeDriver: true, isInteraction: false }).start();
  }

  private run(step: Step) {
    const ms = Math.max(0, this.due - Date.now());
    if (step.to) this.glide(step, ms);
    this.timer = setTimeout(() => this.next(), ms);
  }

  private next() {
    this.timer = undefined;
    const step = this.list[++this.index];
    const { x, y } = this.agent.point;
    if (!step) {
      const { done } = this;
      this.done = undefined;
      this.show({ turn: ++this.turn, depth: y * 100 });
      return done?.();
    }
    const now = Date.now();
    // Nobody rushes through what a busy phone missed.
    if (now - this.due > 400) this.due = now;
    this.due += step.ms;
    this.show({ step: { ...step, face: facing(step, { x: x * 100, y: y * 100 }, this.width, this.height) }, turn: ++this.turn, depth: step.to?.y ?? y * 100 });
    this.run(step);
  }
}
