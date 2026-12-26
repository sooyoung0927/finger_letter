import { execFile } from 'node:child_process';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { speechLang } from '../src/speechLang';

const MAX_TEXT_LENGTH = 100;

/** 개발 서버에서만 동작하는 /api/tts?text=... : Windows 음성으로 WAV를 만든다. */
export function ttsPlugin(): Plugin {
  let script = '';
  return {
    name: 'finger-letter-tts',
    apply: 'serve',
    configResolved(config) {
      script = join(config.root, 'server', 'tts.ps1');
    },
    configureServer(server) {
      server.middlewares.use('/api/tts', async (req, res) => {
        const text = new URL(req.url ?? '', 'http://localhost').searchParams.get('text')?.trim();
        if (!text || text.length > MAX_TEXT_LENGTH) {
          res.writeHead(400).end();
          return;
        }
        try {
          const wav = await synthesize(script, text);
          res.writeHead(200, { 'Content-Type': 'audio/wav' }).end(wav);
        } catch (error) {
          server.config.logger.error(`음성 파일을 만들지 못했습니다: ${error}`);
          res.writeHead(500).end();
        }
      });
    },
  };
}

function synthesize(script: string, text: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script],
      {
        encoding: 'buffer',
        maxBuffer: 20 * 1024 * 1024,
        timeout: 15_000,
        windowsHide: true,
        // 입력한 글자가 명령으로 해석되지 않도록 환경 변수로 넘긴다.
        env: { ...process.env, TTS_TEXT: text, TTS_LANG: speechLang(text) },
      },
      (error, stdout) => (error ? reject(error) : resolve(stdout)),
    );
  });
}
