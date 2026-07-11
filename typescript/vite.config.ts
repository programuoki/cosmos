import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Load .env files. Only vars prefixed VITE_ are exposed to the browser —
  // that prefix is a guard rail: it makes it hard to leak a server secret
  // into the bundle by accident.
  const env = loadEnv(mode, process.cwd(), '');

  return {
    server: { port: 5173, open: true },
    build: {
      outDir: 'dist',
      sourcemap: true,
    },
    define: {
      __APP_VERSION__: JSON.stringify(process.env['npm_package_version'] ?? '0.0.0'),
    },
  };
});
