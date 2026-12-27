export async function startCamera(video: HTMLVideoElement): Promise<void> {
  // localhost나 HTTPS가 아니면 mediaDevices 자체가 없다.
  if (!navigator.mediaDevices) {
    throw new Error('카메라는 localhost 또는 HTTPS 주소에서만 쓸 수 있어요.');
  }

  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        frameRate: { ideal: 30 },
      },
      audio: false,
    });
  } catch (error) {
    throw new Error(describeCameraError(error), { cause: error });
  }
  await video.play();
}

export function stopCamera(video: HTMLVideoElement): void {
  if (video.srcObject instanceof MediaStream) {
    video.srcObject.getTracks().forEach((track) => track.stop());
  }
  video.srcObject = null;
}

function describeCameraError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  switch (name) {
    case 'NotAllowedError':
      return '카메라 권한이 거부됐어요. 브라우저 설정에서 허용한 뒤 다시 시도해 주세요.';
    case 'NotFoundError':
      return '연결된 카메라를 찾지 못했어요.';
    case 'NotReadableError':
      return '다른 프로그램이 카메라를 쓰고 있는지 확인해 주세요.';
    default:
      return '카메라를 켜지 못했어요.';
  }
}
