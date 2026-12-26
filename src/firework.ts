const COLORS = ['#ffd84d', '#ff5d8f', '#4dd4ff', '#ffffff'];
const SPARK_COUNT = 140;
/** 올라가는 시간과 터진 뒤 사라지는 시간(초) */
const RISE_SECONDS = 0.7;
const BURST_SECONDS = 2;

// 아래 값은 모두 화면 높이를 1로 본 크기다.
const BURST_Y = 0.35;
const RADIUS = 0.42;
const GRAVITY = 0.08;
const LINE_WIDTH = 0.006;
/** 불꽃이 퍼지다가 느려지는 정도 */
const DRAG = 2.5;
/** 꼬리 길이(초) */
const TRAIL_SECONDS = 0.09;

interface Spark {
  angle: number;
  reach: number;
  color: string;
}

interface Rocket {
  launchedAt: number;
  sparks: Spark[];
}

/** 화면 아래 가운데에서 올라가 크게 터지는 폭죽 */
export class Firework {
  private rockets: Rocket[] = [];

  launch(now: number): void {
    const sparks = Array.from({ length: SPARK_COUNT }, (_, i) => ({
      angle: (i / SPARK_COUNT) * Math.PI * 2,
      reach: RADIUS * (0.25 + 0.75 * Math.sqrt(Math.random())),
      color: COLORS[i % COLORS.length],
    }));
    this.rockets.push({ launchedAt: now, sparks });
  }

  draw(ctx: CanvasRenderingContext2D, now: number): void {
    const age = (rocket: Rocket) => (now - rocket.launchedAt) / 1000;
    this.rockets = this.rockets.filter((rocket) => age(rocket) < RISE_SECONDS + BURST_SECONDS);

    ctx.save();
    ctx.lineCap = 'round';
    for (const rocket of this.rockets) {
      const time = age(rocket);
      if (time < RISE_SECONDS) drawRise(ctx, time);
      else drawBurst(ctx, rocket.sparks, time - RISE_SECONDS);
    }
    ctx.restore();
  }
}

function drawRise(ctx: CanvasRenderingContext2D, time: number): void {
  const { width, height } = ctx.canvas;
  const yAt = (t: number) => {
    const left = 1 - Math.max(t, 0) / RISE_SECONDS;
    return height * (BURST_Y + (1 - BURST_Y) * left * left);
  };
  ctx.lineWidth = LINE_WIDTH * height * 1.5;
  ctx.strokeStyle = COLORS[0];
  line(ctx, width / 2, yAt(time - TRAIL_SECONDS), width / 2, yAt(time));
}

function drawBurst(ctx: CanvasRenderingContext2D, sparks: Spark[], time: number): void {
  const { width, height } = ctx.canvas;
  const spread = (t: number) => 1 - Math.exp(-DRAG * t);
  const fall = (t: number) => GRAVITY * t * t;
  const tail = Math.max(time - TRAIL_SECONDS, 0);

  ctx.lineWidth = LINE_WIDTH * height;
  ctx.globalAlpha = Math.min(1, (BURST_SECONDS - time) / (BURST_SECONDS / 2));
  for (const { angle, reach, color } of sparks) {
    const at = (t: number) => ({
      x: width / 2 + Math.cos(angle) * reach * spread(t) * height,
      y: (BURST_Y + Math.sin(angle) * reach * spread(t) + fall(t)) * height,
    });
    const from = at(tail);
    const to = at(time);
    ctx.strokeStyle = color;
    line(ctx, from.x, from.y, to.x, to.y);
  }
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
