import { HandLandmarker } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
import type { Hand } from './words';

/** 원본(반전 전) 영상의 픽셀 좌표 */
export interface Point {
  x: number;
  y: number;
}

export interface TrackedHand {
  hand: Hand;
  /** MediaPipe 손 랜드마크 21개 */
  points: Point[];
}

export class HandTracker {
  private constructor(private readonly landmarker: HandLandmarker) {}

  static async create(): Promise<HandTracker> {
    try {
      return new HandTracker(await createLandmarker('GPU'));
    } catch (error) {
      console.warn('GPU로 손 인식을 시작하지 못해 CPU를 사용합니다.', error);
      return new HandTracker(await createLandmarker('CPU'));
    }
  }

  detect(video: HTMLVideoElement, now: number): TrackedHand[] {
    const { landmarks, handedness } = this.landmarker.detectForVideo(video, now);
    const candidates = landmarks.map((hand, i) => ({
      // 반전하지 않은 영상을 넣으므로 라벨이 실제 사용자의 손과 일치한다.
      hand: (handedness[i][0].categoryName === 'Left' ? 'left' : 'right') as Hand,
      score: handedness[i][0].score,
      points: hand.map((p) => ({ x: p.x * video.videoWidth, y: p.y * video.videoHeight })),
    }));
    return resolveSameLabel(candidates);
  }
}

/** 두 손이 같은 쪽으로 분류되면 확신이 낮은 손을 반대쪽으로 본다. */
function resolveSameLabel(hands: (TrackedHand & { score: number })[]): TrackedHand[] {
  if (hands.length < 2 || hands[0].hand !== hands[1].hand) return hands;

  const [sure, unsure] = [...hands].sort((a, b) => b.score - a.score);
  // 거의 같은 자리라면 한 손이 두 번 잡힌 것이다.
  if (distance(sure.points[9], unsure.points[9]) < handSize(sure.points) * 0.5) return [sure];
  return [sure, { ...unsure, hand: sure.hand === 'left' ? 'right' : 'left' }];
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** 손목(0) ~ 중지 뿌리(9) 거리 */
export function handSize(points: Point[]): number {
  return distance(points[0], points[9]);
}

function createLandmarker(delegate: 'GPU' | 'CPU'): Promise<HandLandmarker> {
  return HandLandmarker.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    {
      baseOptions: {
        modelAssetPath: `${import.meta.env.BASE_URL}models/hand_landmarker.task`,
        delegate,
      },
      runningMode: 'VIDEO',
      numHands: 2,
    },
  );
}
