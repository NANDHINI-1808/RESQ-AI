import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig(() => {
    return { server: { proxy: Object.fromEntries(['/api/cases','/api/eval','/api/review','/api/login','/api/logout','/api/me','/api/register','/api/activity','/api/users','/health'].map(p => [p, 'http://127.0.0.1:8787'])) }, plugins: [react(), tailwind()] }
})
