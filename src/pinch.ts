import { distance, handSize, type TrackedHand } from './handTracker';
import { FINGERS, type Finger, type Hand } from './words';

/** 비율이 이 값보다 작으면 터치 */
const TOUCH_RATIO = 0.25;
/** 비율이 이 값보다 크면 해제 */
const RELEASE_RATIO = 0.4;
/** 손 인식이 잠깐 끊겨도 터치 상태를 유지하는 시간(ms) */
const LOST_GRACE_MS = 500;

const THUMB_TIP = 4;
export const FINGER_TIPS: Record<Finger, number> = { index: 8, middle: 12, ring: 16, pinky: 20 };

export interface Pinch {
  hand: Hand;
  finger: Finger;
}

interface HandState {
  active: Finger | null;
  lastSeen: number;
}

export class PinchDetector {
  private readonly states: Record<Hand, HandState> = {
    left: { active: null, lastSeen: 0 },
    right: { active: null, lastSeen: 0 },
  };

  /** 이번 프레임에 새로 닿은 손가락만 돌려준다. */
  update(hands: TrackedHand[], now: number): Pinch[] {
    const started: Pinch[] = [];

    for (const { hand, points } of hands) {
      const state = this.states[hand];
      if (now - state.lastSeen > LOST_GRACE_MS) state.active = null;
      state.lastSeen = now;

      const size = handSize(points);
      if (size === 0) continue;
      const ratio = (finger: Finger) =>
        distance(points[THUMB_TIP], points[FINGER_TIPS[finger]]) / size;

      if (state.active && ratio(state.active) > RELEASE_RATIO) state.active = null;
      // 닿아 있던 손가락을 떼기 전에는 다른 손가락을 인정하지 않는다.
      if (state.active) continue;

      const closest = FINGERS.reduce((a, b) => (ratio(b) < ratio(a) ? b : a));
      if (ratio(closest) < TOUCH_RATIO) {
        state.active = closest;
        started.push({ hand, finger: closest });
      }
    }
    return started;
  }

  activeFinger(hand: Hand): Finger | null {
    return this.states[hand].active;
  }
}
