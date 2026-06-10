import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppMode, AppSettings, VocabItem, Wordbook, WordEntry } from '@/types';
import {
  createVocabItem,
  isDue,
  markForgotten,
  markRemembered,
} from '@/services/srs';
import { normalizeWordbook, parseTxtWordbook } from '@/services/wordbookParser';

const defaultSettings: AppSettings = {
  alwaysOnTop: false,
  backgroundMode: 'solid',
  backgroundColor: '#1a1a2e',
  backgroundOpacity: 0.85,
  backgroundImage: null,
  wordColor: '#f0f0f5',
  translationColor: '#6c9eff',
  selectedBookId: null,
  lastWordIndex: 0,
  minimalMode: false,
};

interface AppState {
  settings: AppSettings;
  minimalActive: boolean;
  currentBook: Wordbook | null;
  wordIndex: number;
  revealed: boolean;
  vocabList: VocabItem[];
  mode: AppMode;
  reviewQueue: WordEntry[];
  reviewIndex: number;
  bookMetas: Array<{
    id: string;
    name: string;
    count: number;
    path: string;
    deletable: boolean;
  }>;

  setSettings: (partial: Partial<AppSettings>) => void;
  setMinimalActive: (active: boolean) => void;
  loadBookMetas: () => Promise<void>;
  selectBook: (meta: { id: string; name: string; path: string }) => Promise<void>;
  importBook: () => Promise<void>;
  deleteBook: () => Promise<void>;
  setMode: (mode: AppMode) => void;
  reveal: () => void;
  hide: () => void;
  nextWord: () => void;
  prevWord: () => void;
  addToVocab: () => boolean;
  removeFromVocab: (wordId: string) => void;
  removeCurrentFromVocab: () => boolean;
  isInVocab: (wordId: string) => boolean;
  buildReviewQueue: () => void;
  reviewRemembered: () => void;
  reviewForgotten: () => void;
  nextReview: () => void;
  prevReview: () => void;
  getCurrentWord: () => WordEntry | null;
  getDueCount: () => number;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      settings: defaultSettings,
      minimalActive: false,
      currentBook: null,
      wordIndex: 0,
      revealed: false,
      vocabList: [],
      mode: 'learn',
      reviewQueue: [],
      reviewIndex: 0,
      bookMetas: [],

      setSettings: (partial) =>
        set((s) => ({ settings: { ...s.settings, ...partial } })),

      setMinimalActive: (active) =>
        set((s) => ({
          minimalActive: active,
          settings: { ...s.settings, minimalMode: active },
        })),

      loadBookMetas: async () => {
        if (!window.electronAPI) return;
        const metas = await window.electronAPI.listWordbooks();
        set({ bookMetas: metas });
      },

      selectBook: async (meta) => {
        if (!window.electronAPI) return;
        const isTxt = meta.path.endsWith('.txt');
        const raw = await window.electronAPI.loadWordbook(meta.path, isTxt ? 'txt' : 'json');
        const txtContent =
          typeof raw === 'string'
            ? raw
            : (raw as { content?: string }).content ?? '';
        const book =
          isTxt || (raw as { __format?: string }).__format === 'txt'
            ? parseTxtWordbook(txtContent, meta.id, meta.name)
            : normalizeWordbook(raw, meta.id, meta.name);
        const { settings } = get();
        const idx = Math.min(settings.lastWordIndex, Math.max(0, book.words.length - 1));
        set({
          currentBook: book,
          wordIndex: idx,
          revealed: false,
          settings: { ...settings, selectedBookId: meta.id, lastWordIndex: idx },
        });
      },

      importBook: async () => {
        if (!window.electronAPI) return;
        const path = await window.electronAPI.importWordbook();
        if (path) await get().loadBookMetas();
      },

      deleteBook: async () => {
        if (!window.electronAPI) return;
        const { settings, bookMetas } = get();
        const meta = bookMetas.find((b) => b.id === settings.selectedBookId);
        if (!meta) return;
        if (!meta.deletable) return;

        const result = await window.electronAPI.deleteWordbook(meta.path, meta.name);
        if (result.cancelled || !result.ok) return;

        await get().loadBookMetas();
        const nextMetas = get().bookMetas;
        if (nextMetas.length > 0) {
          await get().selectBook(nextMetas[0]);
        } else {
          set({
            currentBook: null,
            wordIndex: 0,
            revealed: false,
            settings: { ...get().settings, selectedBookId: null, lastWordIndex: 0 },
          });
        }
      },

      setMode: (mode) => {
        set({ mode, revealed: false });
        if (mode === 'review') get().buildReviewQueue();
      },

      reveal: () => set({ revealed: true }),
      hide: () => set({ revealed: false }),

      nextWord: () => {
        const { currentBook, wordIndex, settings } = get();
        if (!currentBook) return;
        const next = Math.min(wordIndex + 1, currentBook.words.length - 1);
        set({
          wordIndex: next,
          revealed: false,
          settings: { ...settings, lastWordIndex: next },
        });
      },

      prevWord: () => {
        const { wordIndex, settings } = get();
        const prev = Math.max(wordIndex - 1, 0);
        set({
          wordIndex: prev,
          revealed: false,
          settings: { ...settings, lastWordIndex: prev },
        });
      },

      addToVocab: () => {
        const word = get().getCurrentWord();
        if (!word || !word.bookId) return false;
        const { vocabList } = get();
        if (vocabList.some((v) => v.wordId === word.id)) return false;
        set({
          vocabList: [
            ...vocabList,
            createVocabItem(
              word.id,
              word.word,
              word.bookId,
              word.translation,
              word.phonetic,
              word.examples
            ),
          ],
        });
        return true;
      },

      removeFromVocab: (wordId) =>
        set((s) => ({ vocabList: s.vocabList.filter((v) => v.wordId !== wordId) })),

      removeCurrentFromVocab: () => {
        const word = get().getCurrentWord();
        if (!word || get().mode !== 'learn') return false;
        const { vocabList } = get();
        if (!vocabList.some((v) => v.wordId === word.id)) return false;
        set({ vocabList: vocabList.filter((v) => v.wordId !== word.id) });
        return true;
      },

      isInVocab: (wordId) => get().vocabList.some((v) => v.wordId === wordId),

      buildReviewQueue: () => {
        const due = get().vocabList.filter((v) => isDue(v));
        const words: WordEntry[] = due.map((v) => ({
          id: v.wordId,
          word: v.word,
          phonetic: v.phonetic,
          translation: v.translation,
          examples: v.examples,
          bookId: v.bookId,
        }));
        set({ reviewQueue: words, reviewIndex: 0, revealed: false });
      },

      reviewRemembered: () => {
        const { reviewQueue, reviewIndex, vocabList } = get();
        const entry = reviewQueue[reviewIndex];
        if (!entry) return;
        set({
          vocabList: vocabList.map((v) =>
            v.wordId === entry.id ? markRemembered(v) : v
          ),
        });
        get().nextReview();
      },

      reviewForgotten: () => {
        const { reviewQueue, reviewIndex, vocabList } = get();
        const entry = reviewQueue[reviewIndex];
        if (!entry) return;
        set({
          vocabList: vocabList.map((v) =>
            v.wordId === entry.id ? markForgotten(v) : v
          ),
        });
        get().nextReview();
      },

      nextReview: () => {
        const { reviewQueue, reviewIndex } = get();
        if (reviewIndex < reviewQueue.length - 1) {
          set({ reviewIndex: reviewIndex + 1, revealed: false });
        } else {
          get().buildReviewQueue();
        }
      },

      prevReview: () => {
        const { reviewIndex } = get();
        if (reviewIndex > 0) set({ reviewIndex: reviewIndex - 1, revealed: false });
      },

      getCurrentWord: () => {
        const { mode, currentBook, wordIndex, reviewQueue, reviewIndex } = get();
        if (mode === 'review') return reviewQueue[reviewIndex] ?? null;
        return currentBook?.words[wordIndex] ?? null;
      },

      getDueCount: () => get().vocabList.filter((v) => isDue(v)).length,
    }),
    {
      name: 'desktop-voc-storage',
      partialize: (s) => ({
        settings: s.settings,
        vocabList: s.vocabList,
      }),
      merge: (persisted, current) => {
        const saved = persisted as Partial<AppState> | undefined;
        if (!saved) return current;
        return {
          ...current,
          ...saved,
          settings: { ...defaultSettings, ...saved.settings },
        };
      },
    }
  )
);
