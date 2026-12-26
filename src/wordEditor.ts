import {
  DEFAULT_WORDS,
  getWord,
  resetWords,
  setLabel,
  type Finger,
  type Hand,
} from './words';

const HAND_NAMES: Record<Hand, string> = { left: '왼손', right: '오른손' };
const FINGER_NAMES: Record<Finger, string> = {
  index: '검지',
  middle: '중지',
  ring: '약지',
  pinky: '새끼',
};
/** 거울 모드 화면에서 보이는 왼쪽 → 오른쪽 순서 */
const SCREEN_ORDER: [Hand, Finger[]][] = [
  ['left', ['pinky', 'ring', 'middle', 'index']],
  ['right', ['index', 'middle', 'ring', 'pinky']],
];
const MAX_LENGTH = 20;

export function setupWordEditor(onClose: () => void): void {
  const dialog = document.querySelector<HTMLDialogElement>('#word-dialog')!;
  const fields = document.querySelector<HTMLElement>('#word-fields')!;
  const refreshers: (() => void)[] = [];
  const refresh = () => refreshers.forEach((update) => update());

  for (const [hand, fingers] of SCREEN_ORDER) {
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = HAND_NAMES[hand];
    group.append(legend);

    for (const finger of fingers) {
      const input = document.createElement('input');
      input.maxLength = MAX_LENGTH;
      input.autocomplete = 'off';
      input.placeholder = DEFAULT_WORDS[hand][finger].label;
      input.addEventListener('input', () => setLabel(hand, finger, input.value));
      refreshers.push(() => (input.value = getWord(hand, finger).label));

      const label = document.createElement('label');
      label.append(FINGER_NAMES[finger], input);
      group.append(label);
    }
    fields.append(group);
  }

  dialog.addEventListener('close', onClose);
  document.querySelector('#edit-words')!.addEventListener('click', () => {
    refresh();
    dialog.showModal();
  });
  document.querySelector('#reset-words')!.addEventListener('click', () => {
    resetWords();
    refresh();
  });
}
