export type Hand = 'left' | 'right';
export type Finger = 'index' | 'middle' | 'ring' | 'pinky';

export interface Word {
  /** 화면에 표시할 글자 */
  label: string;
  /** 소리 내어 읽을 말 */
  speech: string;
  /** public/sounds/ 안의 파일 이름(확장자 제외). 사용자가 바꾼 단어에는 없다. */
  sound?: string;
}

export const FINGERS: readonly Finger[] = ['index', 'middle', 'ring', 'pinky'];

export const DEFAULT_WORDS: Record<Hand, Record<Finger, Word>> = {
  left: {
    pinky: { label: 'Happy', speech: 'Happy', sound: 'happy' },
    ring: { label: 'New', speech: 'New', sound: 'new' },
    middle: { label: 'Year', speech: 'Year', sound: 'year' },
    index: { label: 'and', speech: 'and', sound: 'and' },
  },
  right: {
    index: { label: 'Goodbye', speech: 'Goodbye', sound: 'goodbye' },
    middle: { label: '2026', speech: 'twenty twenty-six', sound: '2026' },
    ring: { label: 'Welcome', speech: 'Welcome', sound: 'welcome' },
    pinky: { label: '2027', speech: 'twenty twenty-seven', sound: '2027' },
  },
};

const STORAGE_KEY = 'finger-letter.words';

type CustomLabels = Record<Hand, Partial<Record<Finger, string>>>;

let customLabels = loadCustomLabels();

export function getWord(hand: Hand, finger: Finger): Word {
  const custom = customLabels[hand][finger];
  return custom ? { label: custom, speech: custom } : DEFAULT_WORDS[hand][finger];
}

export function allWords(): Word[] {
  return (['left', 'right'] as const).flatMap((hand) =>
    FINGERS.map((finger) => getWord(hand, finger)),
  );
}

/** 빈 글자나 기본 단어와 같은 글자를 넣으면 기본값으로 돌아간다. */
export function setLabel(hand: Hand, finger: Finger, label: string): void {
  const text = label.trim();
  if (text && text !== DEFAULT_WORDS[hand][finger].label) {
    customLabels[hand][finger] = text;
  } else {
    delete customLabels[hand][finger];
  }
  saveCustomLabels();
}

export function resetWords(): void {
  customLabels = { left: {}, right: {} };
  saveCustomLabels();
}

function loadCustomLabels(): CustomLabels {
  const labels: CustomLabels = { left: {}, right: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    for (const hand of ['left', 'right'] as const) {
      for (const finger of FINGERS) {
        const label: unknown = saved?.[hand]?.[finger];
        if (typeof label === 'string' && label) labels[hand][finger] = label;
      }
    }
  } catch (error) {
    console.warn('저장된 단어를 읽지 못해 기본 단어를 사용합니다.', error);
  }
  return labels;
}

function saveCustomLabels(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customLabels));
  } catch (error) {
    console.warn('단어를 저장하지 못했습니다. 새로고침하면 사라집니다.', error);
  }
}
