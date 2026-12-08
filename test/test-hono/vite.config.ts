import { defineConfig } from 'vite';

// https://vitejs.dev/config/
export default defineConfig({
  oxc: {
    jsx: { runtime: 'automatic', importSource: 'hono/jsx/dom' },
  },
});
