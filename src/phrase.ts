const PHRASE = ['happy', 'new', 'year'];
/** 앞 단어 다음에 이 시간(ms) 안에 이어야 한다. */
const MAX_GAP_MS = 4000;

/** Happy → New → Year를 순서대로 이어서 말했는지 본다. */
export class PhraseDetector {
  private matched = 0;
  private lastTime = 0;

  /** 문장이 완성된 순간에만 true */
  push(label: string, now: number): boolean {
    const word = label.toLowerCase();
    if (now - this.lastTime > MAX_GAP_MS) this.matched = 0;
    this.lastTime = now;

    if (word === PHRASE[this.matched]) this.matched++;
    else this.matched = word === PHRASE[0] ? 1 : 0;

    if (this.matched < PHRASE.length) return false;
    this.matched = 0;
    return true;
  }
}
