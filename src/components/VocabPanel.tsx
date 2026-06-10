import { useMemo, useState } from 'react';
import { Trash2, Volume2, Clock, BookMarked } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { isDue, formatNextReview, STAGE_LABELS } from '@/services/srs';
import { speakWord } from '@/services/tts';
import styles from './VocabPanel.module.css';

type Filter = 'all' | 'due';

export function VocabPanel() {
  const vocabList = useAppStore((s) => s.vocabList);
  const removeFromVocab = useAppStore((s) => s.removeFromVocab);
  const setMode = useAppStore((s) => s.setMode);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    let list = [...vocabList];
    if (filter === 'due') list = list.filter((v) => isDue(v));
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (v) =>
          v.word.toLowerCase().includes(q) ||
          v.translation.toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => a.nextReviewAt - b.nextReviewAt);
  }, [vocabList, filter, query]);

  const dueCount = vocabList.filter((v) => isDue(v)).length;

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <BookMarked size={16} />
          <span>生词本</span>
          <span className={styles.count}>{vocabList.length} 词</span>
        </div>
        {dueCount > 0 && (
          <button className={styles.reviewBtn} onClick={() => setMode('review')}>
            复习待背 {dueCount} 词
          </button>
        )}
      </div>

      <div className={styles.toolbar}>
        <input
          className={styles.search}
          placeholder="搜索单词或释义..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className={styles.filters}>
          <button
            className={filter === 'all' ? styles.filterActive : styles.filterBtn}
            onClick={() => setFilter('all')}
          >
            全部
          </button>
          <button
            className={filter === 'due' ? styles.filterActive : styles.filterBtn}
            onClick={() => setFilter('due')}
          >
            待复习 {dueCount > 0 && `(${dueCount})`}
          </button>
        </div>
      </div>

      {vocabList.length === 0 ? (
        <div className={styles.empty}>
          <p>暂无生词</p>
          <p className={styles.hint}>在单词模式中按 S 键或点击「加入生词本」</p>
        </div>
      ) : items.length === 0 ? (
        <div className={styles.empty}>
          <p>没有匹配的单词</p>
        </div>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => {
            const due = isDue(item);
            return (
              <li key={item.wordId} className={styles.item}>
                <div className={styles.itemMain}>
                  <div className={styles.wordRow}>
                    <span className={styles.word}>{item.word}</span>
                    {due && <span className={styles.dueTag}>待复习</span>}
                  </div>
                  <p className={styles.translation}>{item.translation}</p>
                  <div className={styles.meta}>
                    <span>
                      阶段 {item.stage + 1}/{STAGE_LABELS.length} ·{' '}
                      {STAGE_LABELS[item.stage] ?? '已完成'}
                    </span>
                    <span className={styles.next}>
                      <Clock size={11} />
                      {formatNextReview(item.nextReviewAt)}
                    </span>
                  </div>
                </div>
                <div className={styles.actions}>
                  <button
                    className={styles.iconBtn}
                    onClick={() => speakWord(item.word)}
                    title="发音"
                  >
                    <Volume2 size={15} />
                  </button>
                  <button
                    className={`${styles.iconBtn} ${styles.deleteBtn}`}
                    onClick={() => removeFromVocab(item.wordId)}
                    title="移除"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
