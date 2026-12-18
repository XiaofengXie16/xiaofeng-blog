/// <reference types="bun" />
interface ImportMeta {
  glob(
    pattern: string,
    options: { eager: true; query: "?raw"; import: "default" },
  ): Record<string, string>;
}

declare namespace NodeJS {
  interface ProcessEnv {
    PUBLIC_SITE_URL?: string;
    VITE_SITE_URL?: string;
    SITE_URL?: string;
    GROQ_API_KEY?: string;
    HOST?: string;
    PORT?: string;
  }
}
