import { startCamera, stopCamera } from './camera';
import { HandTracker } from './handTracker';
import { PinchDetector } from './pinch';
import { setupRecorder } from './recorder';
import { render } from './render';
import { SoundPlayer } from './sound';
import { getWord } from './words';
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
  let lastVideoTime = -1;

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    // 카메라의 새 프레임이 왔을 때만 인식한다.
    if (video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;

    const hands = tracker.detect(video, now);
    const started = pinches.update(hands, now);
    // 글자를 바꾸거나 녹화본을 보는 동안에는 소리를 내지 않는다.
    if (!document.querySelector('dialog[open]')) {
      for (const { hand, finger } of started) sound.play(getWord(hand, finger));
    }
    render(ctx, video, hands, (hand) => pinches.activeFinger(hand));
  };
  requestAnimationFrame(frame);
}
