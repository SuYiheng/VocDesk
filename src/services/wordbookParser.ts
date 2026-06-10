import type { ExternalWordItem, Wordbook, WordEntry } from '@/types';

function makeId(word: string, index: number, bookId: string): string {
  return `${bookId}::${word.toLowerCase()}::${index}`;
}

function parseTranslation(item: ExternalWordItem): string {
  if (item.translation) return item.translation;
  if (item.translations?.length) {
    return item.translations
      .map((t) => (t.type ? `${t.type}. ${t.translation}` : t.translation))
      .join('；');
  }
  return '暂无释义';
}

function parseExamples(item: ExternalWordItem): WordEntry['examples'] {
  if (item.sentences?.length) {
    return item.sentences.map((s) => ({
      en: s.en,
      zh: s.zh || s.cn || '',
    }));
  }
  if (item.phrases?.length) {
    return item.phrases.slice(0, 3).map((p) => ({
      en: p.phrase,
      zh: p.translation,
    }));
  }
  return [];
}

function parseWordItem(item: ExternalWordItem, index: number, bookId: string): WordEntry {
  return {
    id: makeId(item.word, index, bookId),
    word: item.word,
    phonetic: item.phonetic || item.usphone || item.ukphone,
    translation: parseTranslation(item),
    examples: parseExamples(item),
    bookId,
  };
}

/** 解析 KyleBing 乱序 TXT：单词\\t释义 */
export function parseTxtWordbook(text: string, bookId: string, bookName?: string): Wordbook {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const words: WordEntry[] = [];
  lines.forEach((line, i) => {
    const tab = line.indexOf('\t');
    if (tab === -1) return;
    const word = line.slice(0, tab).trim();
    const translation = line.slice(tab + 1).trim();
    if (!word || !translation || /^<!DOCTYPE/i.test(word)) return;
    words.push({
      id: makeId(word, i, bookId),
      word,
      translation,
      examples: [],
      bookId,
    });
  });
  return { id: bookId, name: bookName || bookId, words };
}

/** 将各种 JSON 格式统一为应用内部 Wordbook */
export function normalizeWordbook(raw: unknown, bookId: string, bookName?: string): Wordbook {
  if (Array.isArray(raw)) {
    const words = raw.map((item, i) => parseWordItem(item as ExternalWordItem, i, bookId));
    return { id: bookId, name: bookName || bookId, words };
  }

  const obj = raw as Record<string, unknown>;
  const name = (obj.name || obj.title || bookName || bookId) as string;

  if (Array.isArray(obj.words)) {
    const words = (obj.words as ExternalWordItem[]).map((item, i) =>
      parseWordItem(item, i, bookId)
    );
    return { id: bookId, name, words };
  }

  throw new Error('无法识别的单词书格式');
}
