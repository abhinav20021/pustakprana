/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly PATRAM_API_URL?: string;
  readonly VITE_PATRAM_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
