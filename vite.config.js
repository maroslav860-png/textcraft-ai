import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Electron loads the production bundle through file://.
  // Relative asset URLs prevent a white screen in the packaged app.
  base: './'
});
