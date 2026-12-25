/// <reference types="vite/client" />

// Declaring the env vars we use gives us autocomplete AND a compile error
// if we typo one — instead of a silent `undefined` at runtime.
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

// Vite allows any name by default. This switch makes an unknown name an error.
interface ViteTypeOptions {
  strictImportMetaEnv: unknown;
}
