import { defineConfig } from 'vite';

export default defineConfig({
  server: { port: 5173, open: true },
  build: {
    outDir: 'dist',        // `vite build` writes the deployable bundle here
    sourcemap: true,       // ship maps so production stack traces are readable
  },
  define: {
    // Inline a constant at build time (e.g. show the version in an About box)
    __APP_VERSION__: JSON.stringify(process.env['npm_package_version'] ?? '0.0.0'),
  },
});

// Vite reads the .env files by itself. The browser gets ONLY the variables whose
// name starts with VITE_ — that prefix is a GUARD RAIL: it makes it hard to leak a
// server secret into the bundle by accident.
