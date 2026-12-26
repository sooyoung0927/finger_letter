import { speechLang } from './speechLang';
import { allWords, type Word } from './words';

interface Clip {
  buffer: AudioBuffer;
  /** 앞쪽 무음을 건너뛰고 재생을 시작할 위치(초) */
  offset: number;
}

/** 음성 파일을 Web Audio로 재생하고, 파일이 없으면 SpeechSynthesis로 읽는다. */
export class SoundPlayer {
  private readonly context = new AudioContext();
  private readonly recording = this.context.createMediaStreamDestination();
  private readonly clips = new Map<string, Promise<Clip | null>>();
  private readonly ready = new Map<string, Clip>();

  constructor() {
    // 소리가 없을 때도 무음을 계속 보내야 녹화본의 소리와 화면이 어긋나지 않는다.
    const silence = this.context.createConstantSource();
    silence.offset.value = 0;
    silence.connect(this.recording);
    silence.start();
  }

  /** 녹화에 넣을 소리. SpeechSynthesis 소리는 담기지 않는다. */
  get stream(): MediaStream {
    return this.recording.stream;
  }

  /** 자동재생 제한을 풀기 위해 클릭 이벤트 안에서 호출해야 한다. */
  unlock(): void {
    void this.context.resume();
    // 음성 목록은 처음 요청한 뒤에야 채워지므로 미리 불러 둔다.
    speechSynthesis.getVoices();
    const silent = new SpeechSynthesisUtterance(' ');
    silent.volume = 0;
    speechSynthesis.speak(silent);
  }

  /** 지금 쓰는 단어 중 아직 없는 음성만 준비한다. */
  async load(): Promise<void> {
    await Promise.all(allWords().map((word) => this.prepare(word)));
  }

  /** 음성 파일이 없어 녹화에 소리가 담기지 않는 단어 */
  missingWords(): Word[] {
    return allWords().filter((word) => !this.ready.has(clipKey(word)));
  }

  play(word: Word): void {
    const clip = this.ready.get(clipKey(word));
    if (!clip) {
      speak(word.speech);
      return;
    }
    const source = this.context.createBufferSource();
    source.buffer = clip.buffer;
    source.connect(this.context.destination);
    source.connect(this.recording);
    source.start(0, clip.offset);
  }

  private async prepare(word: Word): Promise<void> {
    const key = clipKey(word);
    let loading = this.clips.get(key);
    if (!loading) {
      loading = this.loadFirst(clipUrls(word));
      this.clips.set(key, loading);
    }
    const clip = await loading;
    if (clip) this.ready.set(key, clip);
    // 실패한 단어는 다음에 다시 시도한다.
    else this.clips.delete(key);
  }

  private async loadFirst(urls: string[]): Promise<Clip | null> {
    for (const url of urls) {
      try {
        const response = await fetch(url);
        // Vite는 없는 파일에도 index.html을 200으로 돌려주므로 형식까지 확인한다.
        if (!response.ok || !response.headers.get('content-type')?.startsWith('audio/')) continue;
        const buffer = await this.context.decodeAudioData(await response.arrayBuffer());
        return { buffer, offset: leadingSilence(buffer) };
      } catch (error) {
        console.warn(`${url}을(를) 불러오지 못했습니다.`, error);
      }
    }
    return null;
  }
}

function clipKey(word: Word): string {
  return word.sound ? `file:${word.sound}` : `text:${word.speech}`;
}

function clipUrls(word: Word): string[] {
  if (word.sound) {
    // 직접 구한 mp3가 있으면 기본 wav보다 먼저 쓴다.
    return ['mp3', 'wav'].map((ext) => `${import.meta.env.BASE_URL}sounds/${word.sound}.${ext}`);
  }
  // 바꾼 단어의 음성은 개발 서버(server/ttsPlugin.ts)만 만들 수 있다.
  return import.meta.env.DEV ? [`/api/tts?text=${encodeURIComponent(word.speech)}`] : [];
}

function leadingSilence(buffer: AudioBuffer): number {
  const start = buffer.getChannelData(0).findIndex((sample) => Math.abs(sample) > 0.01);
  // 첫소리가 잘리지 않게 조금 앞에서 시작한다.
  return Math.max(start / buffer.sampleRate - 0.02, 0);
}

function speak(text: string): void {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = speechLang(text);
  // 기기에 설치된 음성이 네트워크 음성보다 반응이 빠르다.
  const voices = speechSynthesis
    .getVoices()
    .filter((v) => v.lang.replace('_', '-') === utterance.lang);
  utterance.voice = voices.find((v) => v.localService) ?? voices[0] ?? null;
  speechSynthesis.speak(utterance);
}
