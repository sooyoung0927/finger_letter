import { defineConfig } from 'vite';
import { ttsPlugin } from './server/ttsPlugin';

export default defineConfig({
  plugins: [ttsPlugin()],
});
