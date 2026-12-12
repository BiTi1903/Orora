import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: { manifest: true },
  optimizeDeps: { include: ["react", "react-dom/client", "react/jsx-dev-runtime", "react-router-dom", "firebase/app", "firebase/auth", "firebase/firestore", "firebase-admin/app", "firebase-admin/auth", "firebase-admin/firestore", "qrcode", "vietnam-divisions-js/v3", "read-excel-file/browser", "write-excel-file/browser"] },
})
