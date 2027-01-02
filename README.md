# finger-letter

카메라에 양손을 펴 보이고, 엄지와 다른 손가락을 맞대면 그 손가락의 단어가 음성으로 나오는 바이브코딩 기반 웹앱입니다.

**바로 써 보기: https://finger-letter.vercel.app**

## 시연 영상

[![손가락을 맞대 단어를 말하고 폭죽과 컨페티를 터뜨리는 시연 영상](docs/demo.webp)](docs/demo.mp4)

이미지를 누르면 소리가 나오는 영상을 볼 수 있습니다.

## 기능

- 양손을 인식해 손가락 끝마다 단어를 표시합니다.
- 엄지와 손가락을 맞대면 그 단어를 강조하고 소리를 냅니다.
- 열 손가락을 모두 펴고 손을 흔들면 컨페티가 터집니다.
- Happy, New, Year를 순서대로 이어서 말하면 폭죽이 터집니다.
- 손가락 8개의 단어를 원하는 글자로 바꿀 수 있습니다. 바꾼 단어는 브라우저에 저장됩니다.
- 화면과 단어 소리를 함께 녹화해 내려받을 수 있습니다.

## 사용 방법

1. **시작하기**를 누르고 카메라를 허용합니다.
2. 양손 손바닥을 카메라에 보여 줍니다.
3. 엄지와 다른 손가락을 맞댑니다. 다시 소리를 내려면 뗐다가 맞댑니다.
4. 단어를 바꾸려면 오른쪽 위 **글자 바꾸기**를 누릅니다.
5. 영상을 찍으려면 아래쪽 **녹화 시작**을 누릅니다. 정지하면 미리보기에서 내려받을 수 있습니다.

### 기본 단어

거울처럼 보이는 화면에서 왼쪽부터 오른쪽 순서입니다.

| 손     | 손가락 | 단어    |
| ------ | ------ | ------- |
| 왼손   | 새끼   | Happy   |
| 왼손   | 약지   | New     |
| 왼손   | 중지   | Year    |
| 왼손   | 검지   | and     |
| 오른손 | 검지   | Goodbye |
| 오른손 | 중지   | 2026    |
| 오른손 | 약지   | Welcome |
| 오른손 | 새끼   | 2027    |

## 내 컴퓨터에서 실행하기

Node.js 22.12 이상이 필요합니다.

```
npm install
npm run dev
```

터미널에 나오는 주소(보통 http://localhost:5173)를 엽니다. 카메라는 localhost나 HTTPS 주소에서만 동작합니다.

| 명령              | 하는 일                         |
| ----------------- | ------------------------------- |
| `npm run dev`     | 개발 서버 실행                  |
| `npm run build`   | 타입 검사 후 `dist/`에 빌드     |
| `npm run preview` | 빌드한 결과를 로컬에서 확인     |

## 소리

- **기본 단어**는 `public/sounds/`의 음성 파일로 재생합니다. `happy.mp3`처럼 같은 이름의 mp3를 넣으면 wav보다 먼저 씁니다.
- **바꾼 단어**는 실행하는 곳에 따라 다릅니다.

| 실행하는 곳                | 소리                     | 녹화본에 소리 |
| -------------------------- | ------------------------ | ------------- |
| Windows에서 `npm run dev`  | Windows 음성으로 만든 파일 | 담김          |
| 배포된 사이트, 그 외       | 브라우저 음성 합성       | 담기지 않음   |

한글이 들어간 단어는 한국어 음성으로, 나머지는 영어 음성으로 읽습니다. 해당 언어의 음성이 기기에 있어야 합니다.

## 개인정보

- 손 인식과 녹화는 브라우저 안에서 처리합니다. 카메라 영상과 녹화본은 서버로 보내지 않습니다.
- 손 인식에 쓰는 MediaPipe는 성능과 사용 통계를 Google로 보냅니다. 카메라 영상은 포함되지 않습니다. ([MediaPipe 개인정보 안내](https://goo.gle/mediapipe-privacy))
- 바꾼 단어를 브라우저의 온라인 음성으로 읽을 때는 그 글자가 음성 서비스로 전송될 수 있습니다.

## 기술

Vite, TypeScript, [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker), Web Audio API, MediaRecorder

```
public/
  models/            # 손 인식 모델
  sounds/            # 기본 단어 음성
server/              # 개발 서버용 음성 파일 만들기 (Windows)
src/
  main.ts            # 시작, 루프
  camera.ts          # 카메라 연결
  handTracker.ts     # 손 인식
  pinch.ts           # 터치 판정 (민감도 조정)
  wave.ts            # 손 흔들기 판정
  confetti.ts        # 컨페티 효과
  phrase.ts          # Happy New Year 판정
  firework.ts        # 폭죽 효과
  sound.ts           # 음성 재생
  speechLang.ts      # 한국어/영어 음성 선택
  render.ts          # 영상, 글자 그리기
  words.ts           # 손가락별 단어, 저장
  wordEditor.ts      # 글자 바꾸기 창
  recorder.ts        # 녹화
```
