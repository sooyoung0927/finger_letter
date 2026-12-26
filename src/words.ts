export type Hand = 'left' | 'right';
export type Finger = 'index' | 'middle' | 'ring' | 'pinky';

export interface Word {
  /** 화면에 표시할 글자 */
  label: string;
  /** 소리 내어 읽을 말 */
  speech: string;
  /** public/sounds/ 안의 파일 이름 */
  sound: string;
}

export const FINGERS: readonly Finger[] = ['index', 'middle', 'ring', 'pinky'];

export const WORDS: Record<Hand, Record<Finger, Word>> = {
  left: {
    pinky: { label: 'Happy', speech: 'Happy', sound: 'happy.mp3' },
    ring: { label: 'New', speech: 'New', sound: 'new.mp3' },
    middle: { label: 'Year', speech: 'Year', sound: 'year.mp3' },
    index: { label: 'and', speech: 'and', sound: 'and.mp3' },
  },
  right: {
    index: { label: 'Goodbye', speech: 'Goodbye', sound: 'goodbye.mp3' },
    middle: { label: '2026', speech: 'twenty twenty-six', sound: '2026.mp3' },
    ring: { label: 'Welcome', speech: 'Welcome', sound: 'welcome.mp3' },
    pinky: { label: '2027', speech: 'twenty twenty-seven', sound: '2027.mp3' },
  },
};
