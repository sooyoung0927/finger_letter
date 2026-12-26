import type { Point } from './handTracker';

/** 올라가는 시간과 터진 뒤 사라지는 시간(초) */
const RISE_SECONDS = 0.8;
const BURST_SECONDS = 2.8;
/** 불꽃이 또렷이 보이도록 배경을 어둡게 하는 정도 (0~1) */
const DIM = 0.5;

// 아래 값은 모두 화면 높이를 1로 본 크기다.
const BURST_Y = 0.38;
/** 떨어지는 속도(초당). 공기 저항 때문에 이 속도보다 빨라지지 않는다. */
const FALL_SPEED = 0.09;
const TRAIL_WIDTH = 0.009;
const GLOW_SIZE = 0.028;
/** 불꽃이 퍼지다가 느려지는 정도 */
const DRAG = 2.2;

/** 꼬리 길이(초)와, 휘어 보이도록 나눠 그리는 수 */
const TRAIL_SECONDS = 0.54;
const TRAIL_STEPS = 4;
const RISE_TRAIL_STEPS = 24;

type Rgb = [number, number, number];
const WHITE: Rgb = [255, 255, 255];

interface Layer {
  count: number;
  radius: number;
  color: Rgb;
}

/** 바깥은 금빛, 안쪽은 분홍과 하늘색 */
const LAYERS: Layer[] = [
  { count: 110, radius: 0.46, color: [255, 176, 64] },
  { count: 60, radius: 0.3, color: [255, 84, 150] },
  { count: 28, radius: 0.15, color: [110, 205, 255] },
];

interface Spark {
  /** 퍼지는 방향과 거리 */
  dx: number;
  dy: number;
  /** 반짝이는 박자를 서로 다르게 하는 값 */
  phase: number;
}

interface Rocket {
  launchedAt: number;
  layers: { glow: HTMLCanvasElement; streak: HTMLCanvasElement; sparks: Spark[] }[];
}

/** 화면 아래 가운데에서 올라가 크게 터지는 폭죽 */
export class Firework {
  private rockets: Rocket[] = [];

  launch(now: number): void {
    this.rockets.push({
      launchedAt: now,
      layers: LAYERS.map(({ count, radius, color }) => ({
        glow: glowSprite(color),
        streak: streakSprite(color),
        sparks: Array.from({ length: count }, () => randomSpark(radius)),
      })),
    });
  }

  draw(ctx: CanvasRenderingContext2D, now: number): void {
    const age = (rocket: Rocket) => (now - rocket.launchedAt) / 1000;
    this.rockets = this.rockets.filter((rocket) => age(rocket) < RISE_SECONDS + BURST_SECONDS);
    if (this.rockets.length === 0) return;

    ctx.save();
    ctx.globalAlpha = DIM * Math.max(...this.rockets.map((rocket) => dimAt(age(rocket))));
    ctx.fillStyle = '#05060f';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // 빛이 겹칠수록 밝아지게 한다.
    ctx.globalCompositeOperation = 'lighter';
    for (const rocket of this.rockets) {
      const time = age(rocket);
      if (time < RISE_SECONDS) drawRise(ctx, rocket, time);
      else drawBurst(ctx, rocket, time - RISE_SECONDS);
    }
    ctx.restore();
  }
}

/** 공 모양으로 고르게 퍼지는 방향을 고른다. */
function randomSpark(radius: number): Spark {
  const angle = Math.random() * Math.PI * 2;
  const depth = Math.random() * 2 - 1;
  const reach = radius * Math.sqrt(1 - depth * depth) * (0.92 + Math.random() * 0.16);
  return {
    dx: Math.cos(angle) * reach,
    dy: Math.sin(angle) * reach,
    phase: Math.random() * Math.PI * 2,
  };
}

function dimAt(time: number): number {
  const fadeIn = time / RISE_SECONDS;
  const fadeOut = (RISE_SECONDS + BURST_SECONDS - time);
  return Math.max(0, Math.min(1, fadeIn, fadeOut));
}

function drawRise(ctx: CanvasRenderingContext2D, rocket: Rocket, time: number): void {
  const { width, height } = ctx.canvas;
  const at = (t: number) => {
    const left = 1 - Math.max(t, 0) / RISE_SECONDS;
    return {
      x: width / 2 + Math.sin(t * 14) * left * 0.008 * height,
      y: height * (BURST_Y + (1 - BURST_Y) * left * left),
    };
  };
  const { glow } = rocket.layers[0];
  for (let i = RISE_TRAIL_STEPS; i >= 0; i--) {
    const { x, y } = at(time - i * 0.012);
    const strength = 1 - i / (RISE_TRAIL_STEPS + 1);
    ctx.globalAlpha = strength * strength;
    drawGlow(ctx, glow, x, y, GLOW_SIZE * height * (0.4 + strength));
  }
}

function drawBurst(ctx: CanvasRenderingContext2D, rocket: Rocket, time: number): void {
  const { width, height } = ctx.canvas;
  const centerX = width / 2;
  const centerY = BURST_Y * height;

  // 터지는 순간의 섬광
  if (time < 0.35) {
    const flash = 1 - time / 0.35;
    ctx.globalAlpha = flash * flash;
    drawGlow(ctx, rocket.layers[0].glow, centerX, centerY, height * 0.9);
  }

  const fade = Math.min(1, (BURST_SECONDS - time) / (BURST_SECONDS * 0.6));
  // 처음에는 하얗게 타오르다가 제 색으로 바뀐다.
  const heat = Math.max(0, 1 - time / 0.5);

  for (const { glow, streak, sparks } of rocket.layers) {
    const at = (spark: Spark, t: number) => {
      const spread = 1 - Math.exp(-DRAG * t);
      return {
        x: centerX + spark.dx * spread * height,
        y: centerY + (spark.dy * spread + FALL_SPEED * (t - spread / DRAG)) * height,
      };
    };

    for (const spark of sparks) {
      const trail = (step: number) =>
        at(spark, Math.max(0, time - TRAIL_SECONDS * (1 - step / TRAIL_STEPS)));
      let from = trail(0);
      for (let step = 0; step < TRAIL_STEPS; step++) {
        const to = trail(step + 1);
        ctx.globalAlpha = fade;
        drawStreak(ctx, streak, step, from, to, TRAIL_WIDTH * height);
        if (heat > 0) {
          ctx.globalAlpha = heat;
          drawStreak(ctx, streakSprite(WHITE), step, from, to, TRAIL_WIDTH * height);
        }
        from = to;
      }
    }

    for (const spark of sparks) {
      // 사그라들수록 더 심하게 깜빡인다.
      const flicker = 1 - (1 - fade) * (0.5 + 0.5 * Math.sin(time * 38 + spark.phase));
      const head = at(spark, time);
      ctx.globalAlpha = fade * flicker;
      drawGlow(ctx, glow, head.x, head.y, GLOW_SIZE * height);

      // 끝 무렵 꼬리 근처에서 잔불이 반짝인다.
      if (time > 0.7 && Math.sin(time * 23 + spark.phase * 5) > 0.55) {
        const ember = at(spark, time - 0.15 - (spark.phase / (Math.PI * 2)) * 0.5);
        ctx.globalAlpha = Math.min(1, fade * 1.3);
        drawGlow(ctx, glow, ember.x, ember.y, GLOW_SIZE * height * 0.6);
      }
    }
  }
}

function drawGlow(
  ctx: CanvasRenderingContext2D,
  glow: HTMLCanvasElement,
  x: number,
  y: number,
  size: number,
): void {
  ctx.drawImage(glow, x - size / 2, y - size / 2, size, size);
}

/** 빛줄기 그림에서 step번째 조각을 from → to로 늘여 그린다. */
function drawStreak(
  ctx: CanvasRenderingContext2D,
  streak: HTMLCanvasElement,
  step: number,
  from: Point,
  to: Point,
  width: number,
): void {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.1) return;
  const slice = streak.width / TRAIL_STEPS;
  ctx.setTransform(dx / length, dy / length, -dy / length, dx / length, from.x, from.y);
  ctx.drawImage(streak, step * slice, 0, slice, streak.height, 0, -width / 2, length, width);
  ctx.resetTransform();
}

const glowSprites = new Map<string, HTMLCanvasElement>();

/** 가운데가 하얗고 바깥으로 번지는 빛. 색마다 한 번만 만든다. */
function glowSprite(color: Rgb): HTMLCanvasElement {
  const key = color.join();
  const cached = glowSprites.get(key);
  if (cached) return cached;

  const size = 128;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const ctx = sprite.getContext('2d')!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgb(255 255 255)');
  gradient.addColorStop(0.15, `rgb(${color.join(' ')} / 90%)`);
  gradient.addColorStop(0.4, `rgb(${color.join(' ')} / 25%)`);
  gradient.addColorStop(1, `rgb(${color.join(' ')} / 0%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  glowSprites.set(key, sprite);
  return sprite;
}

const streakSprites = new Map<string, HTMLCanvasElement>();

/** 왼쪽 끝은 가늘고 흐리고, 오른쪽 끝은 굵고 밝은 빛줄기. 색마다 한 번만 만든다. */
function streakSprite(color: Rgb): HTMLCanvasElement {
  const key = color.join();
  const cached = streakSprites.get(key);
  if (cached) return cached;

  const sprite = document.createElement('canvas');
  sprite.width = 128;
  sprite.height = 16;
  const ctx = sprite.getContext('2d')!;
  const middle = sprite.height / 2;
  ctx.fillStyle = `rgb(${color.join(' ')})`;
  for (let x = 0; x < sprite.width; x++) {
    const strength = (x + 1) / sprite.width;
    const half = middle * (0.3 + 0.7 * strength);
    for (let y = 0; y < sprite.height; y++) {
      const edge = Math.max(0, 1 - Math.abs(y + 0.5 - middle) / half);
      ctx.globalAlpha = strength ** 1.6 * edge;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  streakSprites.set(key, sprite);
  return sprite;
}
