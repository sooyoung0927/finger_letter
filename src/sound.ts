import { DEFAULT_WORDS, type Word } from './words';

/** mp3가 있으면 Web Audio로 재생하고, 없으면 SpeechSynthesis로 읽는다. */
export class SoundPlayer {
  private readonly context = new AudioContext();
  private readonly buffers = new Map<string, AudioBuffer>();

  /** 자동재생 제한을 풀기 위해 클릭 이벤트 안에서 호출해야 한다. */
  unlock(): void {
    void this.context.resume();
    // 음성 목록은 처음 요청한 뒤에야 채워지므로 미리 불러 둔다.
    speechSynthesis.getVoices();
    const silent = new SpeechSynthesisUtterance(' ');
    silent.volume = 0;
    speechSynthesis.speak(silent);
  }

  async load(): Promise<void> {
    const words = Object.values(DEFAULT_WORDS).flatMap((fingers) => Object.values(fingers));
    await Promise.all(words.map(({ sound }) => sound && this.loadFile(sound)));
  }

  play(word: Word): void {
    const buffer = word.sound && this.buffers.get(word.sound);
    if (buffer) {
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      source.connect(this.context.destination);
      source.start();
    } else {
      speak(word.speech);
    }
  }

  private async loadFile(file: string): Promise<void> {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}sounds/${file}`);
      // Vite는 없는 파일에도 index.html을 200으로 돌려주므로 형식까지 확인한다.
      if (!response.ok || !response.headers.get('content-type')?.startsWith('audio/')) return;
      this.buffers.set(file, await this.context.decodeAudioData(await response.arrayBuffer()));
    } catch (error) {
      console.warn(`${file}을(를) 불러오지 못해 음성 합성을 사용합니다.`, error);
    }
  }
}

function speak(text: string): void {
  const utterance = new SpeechSynthesisUtterance(text);
  // 영어 음성은 한글을 읽지 못하므로 한글이 있으면 한국어 음성을 쓴다.
  utterance.lang = /[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(text) ? 'ko-KR' : 'en-US';
  // 기기에 설치된 음성이 네트워크 음성보다 반응이 빠르다.
  const voices = speechSynthesis
    .getVoices()
    .filter((v) => v.lang.replace('_', '-') === utterance.lang);
  utterance.voice = voices.find((v) => v.localService) ?? voices[0] ?? null;
  speechSynthesis.speak(utterance);
}
