# finger-letter

카메라에 양손을 펴 보이고, 엄지와 다른 손가락을 맞대면 그 손가락의 단어가 음성으로 나오는 웹앱

## 단어 배치

손바닥이 카메라를 향한 상태, 거울 모드 화면 기준 (왼쪽 → 오른쪽)

| 손     | 손가락 | 화면 표시 | 읽는 말             |
| ------ | ------ | --------- | ------------------- |
| 왼손   | 새끼   | Happy     | Happy               |
| 왼손   | 약지   | New       | New                 |
| 왼손   | 중지   | Year      | Year                |
| 왼손   | 검지   | and       | and                 |
| 오른손 | 검지   | Goodbye   | Goodbye             |
| 오른손 | 중지   | 2026      | twenty twenty-six   |
| 오른손 | 약지   | Welcome   | Welcome             |
| 오른손 | 새끼   | 2027      | twenty twenty-seven |

## 기술 스택

- Vite + TypeScript (프레임워크, 백엔드 없음)
- 손 인식: MediaPipe Hand Landmarker (`@mediapipe/tasks-vision`), `numHands: 2`
- 화면: `<video>` 입력 + `<canvas>` 출력
- 소리: Web Audio API로 `public/sounds/`의 mp3 재생

## 1단계: 손가락을 맞대면 음성 나오기 (최우선)

### 화면 흐름

1. "시작하기" 버튼 클릭 (브라우저 자동재생 제한 때문에 필요)
2. 카메라 권한 허용
3. 거울 모드로 내 모습 표시
4. 손이 인식되면 각 손가락 끝 위에 단어 표시
5. 엄지와 손가락이 닿으면 음성 재생, 해당 단어 강조

### 터치 판정

- 엄지 끝: 랜드마크 4
- 검지/중지/약지/새끼 끝: 8 / 12 / 16 / 20
- 거리 = (엄지 끝 ~ 손가락 끝) ÷ (손목 0 ~ 중지 뿌리 9)
  - 손 크기나 카메라 거리에 영향받지 않도록 비율로 계산
- 비율 0.25 미만이면 터치, 0.4 초과면 해제 (테스트하며 조정)
- 닿는 순간 한 번만 재생, 뗐다가 다시 닿아야 재생
- 한 손에서 여러 손가락이 걸리면 가장 가까운 하나만 인정

### 주의할 점

- 거울 모드는 영상과 좌표만 뒤집고 글자는 뒤집지 않기
- MediaPipe의 Left/Right 라벨은 입력 영상 반전 여부에 따라 바뀌므로 실제 손으로 확인
- 카메라는 localhost 또는 HTTPS에서만 동작
- mp3 파일이 없으면 SpeechSynthesis(en-US)로 대신 읽기

### 완료 기준

- [ ] 8개 손가락 모두 맞는 단어가 나온다
- [ ] 손가락을 붙이고 있어도 반복 재생되지 않는다
- [ ] 옆 손가락 단어가 잘못 나오지 않는다
- [ ] 양손을 동시에 써도 각각 재생된다
- [ ] 손을 움직이면 글자가 손가락을 따라간다

## 2단계: 원하는 글자 넣기

- 손가락 8개의 단어를 화면에서 수정
- localStorage에 저장
- "기본값으로 되돌리기" 버튼
- 바꾼 단어는 SpeechSynthesis로 읽기

## 3단계: 영상 촬영

- 녹화 시작/정지 버튼
- `canvas.captureStream()` + Web Audio 출력을 합쳐 `MediaRecorder`로 녹화
- 녹화본 미리보기와 다운로드
- SpeechSynthesis 소리는 녹화에 담기지 않으므로, 바꾼 단어는 음성 녹음 기능 추가를 검토

## 폴더 구조

```
public/sounds/     # happy.mp3, new.mp3, year.mp3 ...
src/
  main.ts          # 시작, 루프
  camera.ts        # 카메라 연결
  handTracker.ts   # MediaPipe
  pinch.ts         # 터치 판정
  sound.ts         # 음성 재생
  render.ts        # 영상, 글자 그리기
  words.ts         # 손가락별 단어
```
