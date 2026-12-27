import type { Point } from './handTracker';

type Rgb = [number, number, number];

/** 금박 종이 색. [그늘질 때, 빛을 받을 때] */
const FOILS: [Rgb, Rgb][] = [
  [[206, 152, 66], [255, 214, 130]], // 금색
  [[206, 152, 66], [255, 214, 130]],
  [[214, 188, 142], [255, 240, 208]], // 샴페인
  [[214, 152, 134], [255, 208, 188]], // 로즈골드
  [[196, 196, 204], [255, 255, 255]], // 은백색
];
const PIECES_PER_POINT = 20;
const DUST_PER_POINT = 10;

// 아래 값은 모두 화면 높이를 1로 본 크기다.
const GRAVITY = 0.55;
const MIN_SPEED = 0.3;
const MAX_SPEED = 1.8;
const PIECE_SIZE = 0.018;
const DUST_SIZE = 0.012;
/** 좌우로 하늘거리는 속도 */
const SWAY = 0.05;

/** 공기 저항. 힘차게 튀어나온 뒤 천천히 떨어지게 한다. */
const DRAG = 2.4;
const LIFE_SECONDS = 4.5;
const DUST_LIFE_SECONDS = 2.2;
const FADE_SECONDS = 1.2;

interface Piece {
  /** 종이 조각 사이에서 반짝이는 작은 빛 가루 */
  dust: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  length: number;
  foil: [Rgb, Rgb];
  angle: number;
  spin: number;
  /** 뒤집히는 각도와 속도 */
  flip: number;
  flipSpeed: number;
  life: number;
}

export class Confetti {
  private pieces: Piece[] = [];
  private lastTime = 0;

  /** 화면 좌표(반전 후) 여러 곳에서 위쪽으로 터뜨린다. */
  burst(origins: Point[], height: number): void {
    for (const { x, y } of origins) {
      for (let i = 0; i < PIECES_PER_POINT + DUST_PER_POINT; i++) {
        const dust = i >= PIECES_PER_POINT;
        const direction = -Math.PI / 2 + random(-0.9, 0.9);
        const speed = random(MIN_SPEED, MAX_SPEED) * height;
        // 작은 조각을 많이, 큰 조각을 적게 섞어 깊이감을 낸다.
        const size = (dust ? DUST_SIZE : PIECE_SIZE) * height * (0.5 + Math.random() ** 2);
        this.pieces.push({
          dust,
          x,
          y,
          vx: Math.cos(direction) * speed,
          vy: Math.sin(direction) * speed,
          width: size * (dust ? 1 : random(0.3, 0.55)),
          length: size,
          foil: FOILS[Math.floor(Math.random() * FOILS.length)],
          angle: random(0, Math.PI * 2),
          spin: random(-1.5, 1.5),
          flip: random(0, Math.PI * 2),
          flipSpeed: random(3, 8),
          life: (dust ? DUST_LIFE_SECONDS : LIFE_SECONDS) * random(0.6, 1),
        });
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, now: number): void {
    const { height } = ctx.canvas;
    // 탭을 떠났다 돌아와도 한꺼번에 멀리 움직이지 않게 한다.
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    const slow = Math.exp(-DRAG * dt);

    for (const piece of this.pieces) {
      piece.vx *= slow;
      piece.vy = piece.vy * slow + (GRAVITY / DRAG) * height * (1 - slow);
      piece.flip += piece.flipSpeed * dt;
      piece.angle += piece.spin * dt;
      piece.x += (piece.vx + Math.sin(piece.flip * 0.5) * SWAY * height) * dt;
      piece.y += piece.vy * dt;
      piece.life -= dt;
    }
    this.pieces = this.pieces.filter((piece) => piece.life > 0 && piece.y < height + piece.length);

    for (const piece of this.pieces) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, piece.life / FADE_SECONDS);
      ctx.translate(piece.x, piece.y);
      if (piece.dust) drawDust(ctx, piece);
      else drawFoil(ctx, piece);
      ctx.restore();
    }
  }
}

/** 기울기에 따라 밝기가 바뀌는 금박 조각 */
function drawFoil(ctx: CanvasRenderingContext2D, piece: Piece): void {
  const { width, length, flip, foil } = piece;
  const facing = Math.cos(flip);
  // 빛이 비스듬히 들어와, 정면보다 살짝 기울었을 때 가장 밝다.
  const light = (0.5 + 0.5 * Math.cos(flip - 0.5)) ** 1.5;
  const [dark, bright] = foil;
  const color = dark.map((value, i) => Math.round(value + (bright[i] - value) * light));

  ctx.rotate(piece.angle);
  // 옆면이 보일 때도 완전히 사라지지 않게 최소 두께를 둔다.
  ctx.scale(1, Math.max(Math.abs(facing), 0.1));
  ctx.fillStyle = `rgb(${color.join(' ')})`;
  ctx.fillRect(-width / 2, -length / 2, width, length);

  if (light > 0.93) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= ((light - 0.93) / 0.07) * 0.55;
    const glow = length * 2.2;
    ctx.scale(1, 1 / Math.max(Math.abs(facing), 0.1));
    ctx.drawImage(glowSprite(), -glow / 2, -glow / 2, glow, glow);
  }
}

function drawDust(ctx: CanvasRenderingContext2D, { length, flip }: Piece): void {
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha *= 0.25 + 0.75 * Math.max(0, Math.sin(flip * 2)) ** 2;
  ctx.drawImage(glowSprite(), -length / 2, -length / 2, length, length);
}

let glow: HTMLCanvasElement | undefined;

/** 가운데가 밝고 바깥으로 번지는 따뜻한 빛. 한 번만 만든다. */
function glowSprite(): HTMLCanvasElement {
  if (glow) return glow;
  const size = 64;
  glow = document.createElement('canvas');
  glow.width = glow.height = size;
  const ctx = glow.getContext('2d')!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgb(255 250 235)');
  gradient.addColorStop(0.2, 'rgb(255 226 160 / 70%)');
  gradient.addColorStop(0.5, 'rgb(255 200 110 / 15%)');
  gradient.addColorStop(1, 'rgb(255 200 110 / 0%)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return glow;
}

function random(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
