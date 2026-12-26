import type { Point } from './handTracker';

const COLORS = ['#ffd84d', '#ff5d8f', '#4dd4ff', '#7dff8a', '#b48cff', '#ffffff'];
const PIECES_PER_POINT = 12;

// 아래 값은 모두 화면 높이를 1로 본 크기다.
const GRAVITY = 1.1;
const MIN_SPEED = 0.35;
const MAX_SPEED = 1.0;
const PIECE_SIZE = 0.016;

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  color: string;
}

export class Confetti {
  private pieces: Piece[] = [];
  private lastTime = 0;

  /** 화면 좌표(반전 후) 여러 곳에서 위쪽으로 터뜨린다. */
  burst(origins: Point[], height: number): void {
    for (const { x, y } of origins) {
      for (let i = 0; i < PIECES_PER_POINT; i++) {
        const angle = -Math.PI / 2 + random(-0.9, 0.9);
        const speed = random(MIN_SPEED, MAX_SPEED) * height;
        this.pieces.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: PIECE_SIZE * height * random(0.7, 1.3),
          angle: random(0, Math.PI * 2),
          spin: random(-8, 8),
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        });
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, now: number): void {
    const { height } = ctx.canvas;
    // 탭을 떠났다 돌아와도 한꺼번에 멀리 움직이지 않게 한다.
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    for (const piece of this.pieces) {
      piece.vy += GRAVITY * height * dt;
      piece.vx *= 1 - 0.8 * dt;
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.angle += piece.spin * dt;

      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.angle);
      // 폭을 바꿔 종이가 뒤집히며 떨어지는 것처럼 보이게 한다.
      ctx.scale(Math.cos(piece.angle * 1.7), 1);
      ctx.fillStyle = piece.color;
      ctx.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size / 1.5);
      ctx.restore();
    }
    this.pieces = this.pieces.filter((piece) => piece.y < height + piece.size);
  }
}

function random(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
