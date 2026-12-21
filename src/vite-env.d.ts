/// <reference types="vite/client" />

declare const __APP_VERSION__: string;
declare const __APP_COMMIT__: string;
declare const __APP_BUILD_DATE__: string;
declare const __POLLS_SOURCE__: string;
declare const __POLLS_UPDATED_AT__: string;
declare const __FIRST_ROUND__: string;
declare const __SECOND_ROUND__: string;
declare const __GOATCOUNTER__: string;

/** Index des dossiers d'idées, généré à la compilation (vite.config.ts). */
declare module 'virtual:issue-summary' {
  const summary: Record<string, import('./types').IssueSummary>;
  export default summary;
}

/** Actualités par candidat, découpées à la compilation (vite.config.ts). */
declare module 'virtual:news' {
  export const updatedAt: string;
  export const loaders: Record<string, () => Promise<import('./types').NewsItem[]>>;
}
