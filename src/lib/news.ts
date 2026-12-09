import newsJson from '../data/news.json';
import type { NewsItem } from '../types';

/** Actualités par candidat (Google Actualités, cf. scripts/update-news.mjs). */
export const NEWS = newsJson as unknown as { updatedAt: string; items: Record<string, NewsItem[]> };
