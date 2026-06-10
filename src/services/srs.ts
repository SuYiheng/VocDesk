import type { VocabItem, WordExample } from '@/types';

/**
 * 艾宾浩斯遗忘曲线复习间隔（毫秒）
 * 5分钟 → 30分钟 → 12小时 → 1天 → 2天 → 4天 → 7天 → 15天 → 30天
 */
export const EBBINGHAUS_INTERVALS_MS = [
  5 * 60 * 1000,
  30 * 60 * 1000,
  12 * 60 * 60 * 1000,
  1 * 24 * 60 * 60 * 1000,
  2 * 24 * 60 * 60 * 1000,
  4 * 24 * 60 * 60 * 1000,
  7 * 24 * 60 * 60 * 1000,
  15 * 24 * 60 * 60 * 1000,
  30 * 24 * 60 * 60 * 1000,
];

export const STAGE_LABELS = [
  '5 分钟',
  '30 分钟',
  '12 小时',
  '1 天',
  '2 天',
  '4 天',
  '7 天',
  '15 天',
  '30 天',
];

export function createVocabItem(
  wordId: string,
  word: string,
  bookId: string,
  translation: string,
  phonetic?: string,
  examples: WordExample[] = []
): VocabItem {
  const now = Date.now();
  return {
    wordId,
    word,
    bookId,
    translation,
    phonetic,
    examples,
    addedAt: now,
    stage: 0,
    nextReviewAt: now + EBBINGHAUS_INTERVALS_MS[0],
    reviewCount: 0,
  };
}

export function markRemembered(item: VocabItem): VocabItem {
  const nextStage = Math.min(item.stage + 1, EBBINGHAUS_INTERVALS_MS.length - 1);
  return {
    ...item,
    stage: nextStage,
    nextReviewAt: Date.now() + EBBINGHAUS_INTERVALS_MS[nextStage],
    reviewCount: item.reviewCount + 1,
  };
}

export function markForgotten(item: VocabItem): VocabItem {
  return {
    ...item,
    stage: 0,
    nextReviewAt: Date.now() + EBBINGHAUS_INTERVALS_MS[0],
    reviewCount: item.reviewCount + 1,
  };
}

export function isDue(item: VocabItem, now = Date.now()): boolean {
  return item.nextReviewAt <= now;
}

export function formatNextReview(ts: number): string {
  const diff = ts - Date.now();
  if (diff <= 0) return '现在';
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} 分钟后`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时后`;
  const days = Math.floor(hours / 24);
  return `${days} 天后`;
}
