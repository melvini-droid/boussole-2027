import pollsJson from '../data/polls.json';
import type { PollsData } from '../types';

/** Sondages (chargés seulement par les écrans qui en ont besoin). Allégés à la compilation, cf. vite.config.ts. */
export const POLLS = pollsJson as unknown as PollsData;
