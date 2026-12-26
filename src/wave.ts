import { distance, handSize, type Point, type TrackedHand } from './handTracker';
import type { Hand } from './words';

/** 손 크기 대비 이만큼 움직여야 한 번 흔든 것으로 본다. */
const SWING_RATIO = 0.35;
/** 이 시간(ms) 안에 SWING_COUNT번 방향을 바꿔 움직이면 흔들기 */
const SWING_WINDOW_MS = 1200;
const SWING_COUNT = 3;
/** 계속 흔들 때 다시 터지는 간격(ms) */
const COOLDOWN_MS = 700;
/** 빠르게 흔들면 인식이 잠깐 흐트러지므로 이 시간(ms)까지는 봐준다. */
const GRACE_MS = 300;

const THUMB_JOINT = 3;
const THUMB_TIP = 4;
const MIDDLE_TIP = 12;
const PINKY_BASE = 17;
/** [손가락 끝, 가운데 마디] */
const FINGER_JOINTS = [
  [8, 6],
  [12, 10],
  [16, 14],
  [20, 18],
];

interface Motion {
  /** 지금 방향으로 가장 멀리 간 위치 */
  extreme: number;
  direction: -1 | 0 | 1;
  swings: number[];
  lastOpen: number;
}

/** 양손의 열 손가락을 모두 펴고 흔드는 동작을 찾는다. */
export class WaveDetector {
  private readonly motions: Record<Hand, Motion> = { left: newMotion(), right: newMotion() };
  private lastFired = -Infinity;

  /** 컨페티를 터뜨릴 순간에만 true */
  update(hands: TrackedHand[], now: number): boolean {
    for (const { hand, points } of hands) {
      if (!isOpen(points)) continue;
      const motion = this.motions[hand];
      if (now - motion.lastOpen > GRACE_MS) Object.assign(motion, newMotion(points[MIDDLE_TIP].x));
      motion.lastOpen = now;
      trackSwing(motion, points[MIDDLE_TIP].x, handSize(points) * SWING_RATIO, now);
    }

    const { left, right } = this.motions;
    const bothOpen = [left, right].every((motion) => now - motion.lastOpen <= GRACE_MS);
    const waving = [left, right].some(
      ({ swings }) => swings.filter((time) => now - time <= SWING_WINDOW_MS).length >= SWING_COUNT,
    );
    if (!bothOpen || !waving || now - this.lastFired < COOLDOWN_MS) return false;
    this.lastFired = now;
    return true;
  }
}

function newMotion(x = 0): Motion {
  return { extreme: x, direction: 0, swings: [], lastOpen: -Infinity };
}

function trackSwing(motion: Motion, x: number, threshold: number, now: number): void {
  const moved = x - motion.extreme;
  if (motion.direction !== 0 && moved * motion.direction >= 0) {
    motion.extreme = x;
  } else if (Math.abs(moved) > threshold) {
    motion.direction = moved > 0 ? 1 : -1;
    motion.extreme = x;
    motion.swings = [...motion.swings, now].slice(-SWING_COUNT);
  }
}

function isOpen(points: Point[]): boolean {
  const fingersOpen = FINGER_JOINTS.every(
    ([tip, joint]) => distance(points[tip], points[0]) > distance(points[joint], points[0]) * 1.1,
  );
  // 엄지를 접으면 끝이 손바닥을 가로질러 새끼 쪽으로 온다.
  const thumbOpen =
    distance(points[THUMB_TIP], points[PINKY_BASE]) >
    distance(points[THUMB_JOINT], points[PINKY_BASE]);
  return fingersOpen && thumbOpen;
}
