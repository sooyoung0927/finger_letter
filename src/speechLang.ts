export type SpeechLang = 'ko-KR' | 'en-US';

/** 영어 음성은 한글을 읽지 못하므로 한글이 있으면 한국어 음성을 쓴다. */
export function speechLang(text: string): SpeechLang {
  return /[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(text) ? 'ko-KR' : 'en-US';
}
