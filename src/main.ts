import { startCamera, stopCamera } from './camera';
import { Confetti } from './confetti';
import { Firework } from './firework';
import { HandTracker } from './handTracker';
import { PhraseDetector } from './phrase';
import { FINGER_TIPS, PinchDetector } from './pinch';
import { setupRecorder } from './recorder';
import { render } from './render';
import { SoundPlayer } from './sound';
import { getWord } from './words';
import { WaveDetector } from './wave';
import { setupWordEditor } from './wordEditor';

const video = document.querySelector<HTMLVideoElement>('#video')!;
const canvas = document.querySelector<HTMLCanvasElement>('#canvas')!;
const intro = document.querySelector<HTMLElement>('#intro')!;
const startButton = document.querySelector<HTMLButtonElement>('#start')!;
const status = document.querySelector<HTMLElement>('#status')!;
const ctx = canvas.getContext('2d')!;

let sound: SoundPlayer | undefined;

// 단어를 바꾸고 창을 닫으면 새 단어의 음성을 준비한다.
setupWordEditor(() => void sound?.load());

startButton.addEventListener('click', async () => {
  startButton.disabled = true;
  status.textContent = '카메라와 손 인식을 준비하고 있어요…';
  try {
    sound ??= new SoundPlayer();
    sound.unlock();
    await startCamera(video);
    const [tracker] = await Promise.all([HandTracker.create(), sound.load()]);
    intro.hidden = true;
    runLoop(tracker, sound);
    setupRecorder(canvas, sound);
  } catch (error) {
    console.error(error);
    stopCamera(video);
    status.textContent = error instanceof Error ? error.message : '시작하지 못했어요.';
    startButton.disabled = false;
  }
});

function runLoop(tracker: HandTracker, sound: SoundPlayer): void {
  const pinches = new PinchDetector();
  const waves = new WaveDetector();
  const confetti = new Confetti();
  const phrase = new PhraseDetector();
  const firework = new Firework();
  let lastVideoTime = -1;

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    // 카메라의 새 프레임이 왔을 때만 인식한다.
    if (video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;

    const hands = tracker.detect(video, now);
    const started = pinches.update(hands, now);
    const waved = waves.update(hands, now);
    // 글자를 바꾸거나 녹화본을 보는 동안에는 반응하지 않는다.
    if (!document.querySelector('dialog[open]')) {
      for (const { hand, finger } of started) {
        const word = getWord(hand, finger);
        sound.play(word);
        if (phrase.push(word.label, now)) firework.launch(now);
      }
      if (waved) {
        const tips = hands.flatMap(({ points }) =>
          Object.values(FINGER_TIPS).map((i) => ({
            x: video.videoWidth - points[i].x,
            y: points[i].y,
          })),
        );
        confetti.burst(tips, video.videoHeight);
      }
    }
    render(
      ctx,
      video,
      hands,
      (hand) => pinches.activeFinger(hand),
      () => {
        firework.draw(ctx, now);
        confetti.draw(ctx, now);
      },
    );
  };
  requestAnimationFrame(frame);
}
