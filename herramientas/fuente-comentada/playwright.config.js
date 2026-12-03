import { defineConfig } from '@playwright/test';

// Pruebas en un navegador de verdad. Arranca tests/servidor.js y usa
// "movimiento reducido" para que las animaciones no molesten.
// CHROME_PATH permite usar un Chrome ya instalado en vez de descargar uno.
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    reducedMotion: 'reduce',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: {
    command: 'node tests/servidor.js',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
});
