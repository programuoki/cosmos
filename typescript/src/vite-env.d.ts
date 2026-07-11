/// <reference types="vite/client" />

// Declaring the env vars we use gives us autocomplete AND a compile error
// if we typo one — instead of a silent `undefined` at runtime.
interface ImportMetaEnv {
  readonly VITE_NASA_API_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
