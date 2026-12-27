import type { SoundPlayer } from './sound';

/** 앞에서부터 브라우저가 지원하는 형식을 쓴다. mp4가 공유하기 가장 쉽다. */
const MIME_TYPES = [
  'video/mp4;codecs=avc1.640028,mp4a.40.2',
  'video/webm;codecs=vp9,opus',
  'video/webm',
  'video/mp4',
];
const FPS = 30;
const VIDEO_BITS_PER_SECOND = 12_000_000;

export function setupRecorder(canvas: HTMLCanvasElement, sound: SoundPlayer): void {
  const controls = document.querySelector<HTMLElement>('#record-controls')!;
  const button = document.querySelector<HTMLButtonElement>('#record')!;
  const note = document.querySelector<HTMLElement>('#record-note')!;
  const dialog = document.querySelector<HTMLDialogElement>('#preview-dialog')!;
  const preview = document.querySelector<HTMLVideoElement>('#preview')!;
  const download = document.querySelector<HTMLAnchorElement>('#download')!;

  let recorder: MediaRecorder | null = null;
  let timer = 0;

  const showIdle = () => {
    clearInterval(timer);
    recorder = null;
    button.textContent = '● 녹화 시작';
    button.classList.remove('recording');
  };

  const start = () => {
    const stream = new MediaStream([
      ...canvas.captureStream(FPS).getVideoTracks(),
      ...sound.stream.getAudioTracks(),
    ]);
    const mimeType = MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    const current = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
    });
    const chunks: Blob[] = [];
    current.addEventListener('dataavailable', (event) => chunks.push(event.data));
    current.addEventListener('error', () => {
      note.textContent = '녹화 중에 문제가 생겨 멈췄어요.';
    });
    current.addEventListener('stop', () => {
      // 소리 트랙은 다음 녹화에도 쓰므로 영상 트랙만 끝낸다.
      stream.getVideoTracks().forEach((track) => track.stop());
      showIdle();
      const blob = new Blob(chunks, { type: current.mimeType });
      if (blob.size > 0) showPreview(blob);
    });
    current.start(1000);
    recorder = current;

    const missing = sound.missingWords().map((word) => word.label);
    note.textContent = missing.length ? `소리가 녹화되지 않는 단어: ${missing.join(', ')}` : '';

    const startedAt = performance.now();
    const showTime = () => {
      const seconds = Math.floor((performance.now() - startedAt) / 1000);
      const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
      button.textContent = `■ 녹화 정지 ${time}`;
    };
    showTime();
    timer = window.setInterval(showTime, 250);
    button.classList.add('recording');
  };

  const showPreview = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    preview.src = url;
    download.href = url;
    download.download = `finger-letter-${timestamp()}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`;
    dialog.showModal();
  };

  button.addEventListener('click', () => {
    if (recorder) {
      if (recorder.state !== 'inactive') recorder.stop();
      return;
    }
    try {
      start();
    } catch (error) {
      console.error(error);
      showIdle();
      note.textContent = '이 브라우저에서는 녹화할 수 없어요.';
    }
  });

  // Esc를 잘못 눌러 녹화본을 잃지 않게 한다.
  dialog.addEventListener('cancel', (event) => event.preventDefault());
  dialog.addEventListener('close', () => {
    URL.revokeObjectURL(preview.src);
    preview.removeAttribute('src');
    preview.load();
  });

  showIdle();
  controls.hidden = false;
}

function timestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  return `${date}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}
