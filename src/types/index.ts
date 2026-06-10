export interface WordExample {
  en: string;
  zh: string;
}

export interface WordEntry {
  id: string;
  word: string;
  phonetic?: string;
  translation: string;
  examples: WordExample[];
  bookId?: string;
}

export interface Wordbook {
  id: string;
  name: string;
  words: WordEntry[];
}

/** 兼容 KyleBing/english-vocabulary 等常见 JSON 格式 */
export interface ExternalWordItem {
  word: string;
  phonetic?: string;
  usphone?: string;
  ukphone?: string;
  translation?: string;
  translations?: Array<{ translation: string; type?: string }>;
  phrases?: Array<{ phrase: string; translation: string }>;
  sentences?: Array<{ en: string; zh?: string; cn?: string }>;
}

export type BackgroundMode = 'transparent' | 'solid' | 'image';

export interface AppSettings {
  alwaysOnTop: boolean;
  backgroundMode: BackgroundMode;
  backgroundColor: string;
  backgroundOpacity: number;
  backgroundImage: string | null;
  wordColor: string;
  translationColor: string;
  selectedBookId: string | null;
  lastWordIndex: number;
  minimalMode: boolean;
}

export interface VocabItem {
  wordId: string;
  word: string;
  bookId: string;
  translation: string;
  phonetic?: string;
  examples: WordExample[];
  addedAt: number;
  /** 艾宾浩斯复习阶段 0-8 */
  stage: number;
  /** 下次复习时间戳 */
  nextReviewAt: number;
  reviewCount: number;
}

export type AppMode = 'learn' | 'review' | 'vocab';
