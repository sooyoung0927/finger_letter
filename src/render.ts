import { handSize, type Point, type TrackedHand } from './handTracker';
import { FINGER_TIPS } from './pinch';
import { FINGERS, getWord, type Finger, type Hand } from './words';

export function render(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  hands: TrackedHand[],
  activeFinger: (hand: Hand) => Finger | null,
  drawEffects: () => void,
): void {
  const { canvas } = ctx;
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  }

  // 영상만 좌우로 뒤집는다.
  ctx.save();
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  ctx.restore();

  // 글자가 가리지 않게 효과를 먼저 그린다.
  drawEffects();

  // 글자 크기 제한은 720p 기준이므로 해상도에 맞춰 키운다.
  const scale = Math.min(canvas.width, canvas.height) / 720;
  for (const { hand, points } of hands) {
    const fontSize = Math.min(Math.max(handSize(points) * 0.15, 12 * scale), 33 * scale);
    const active = activeFinger(hand);
    // 강조된 글자가 옆 글자에 가리지 않게 마지막에 그린다.
    const order = [...FINGERS].sort((a, b) => Number(a === active) - Number(b === active));
    for (const finger of order) {
      // 글자는 그대로 두고 좌표만 뒤집는다.
      const tip = points[FINGER_TIPS[finger]];
      const mirrored = { x: canvas.width - tip.x, y: tip.y };
      drawLabel(ctx, getWord(hand, finger).label, mirrored, fontSize, finger === active);
    }
  }
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  tip: Point,
  baseSize: number,
  active: boolean,
): void {
  const size = active ? baseSize * 1.5 : baseSize;
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.12;
  ctx.strokeStyle = '#111';
  ctx.fillStyle = active ? '#ffd84d' : '#fff';

  // 손가락이 화면 가장자리에 있어도 글자가 잘리지 않게 한다.
  const half = ctx.measureText(text).width / 2 + ctx.lineWidth;
  const x = Math.min(Math.max(tip.x, half), ctx.canvas.width - half);
  const y = Math.max(tip.y - baseSize * 0.6, size * 1.3);
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}
