import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The API (uvicorn on :8000) holds the Sensor Bio key; the browser only ever calls /api.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
})
