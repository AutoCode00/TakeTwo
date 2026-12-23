import { defineConfig } from 'vite';
// GitHub project pages live under /TakeTwo/; a custom domain lives at /. The deploy workflow sets BASE_PATH.
export default defineConfig({ base: (process.env.BASE_PATH || '').replace(/\/?$/, '/') });
