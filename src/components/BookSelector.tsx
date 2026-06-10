import { Upload, Trash2 } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import styles from './BookSelector.module.css';

interface BookSelectorProps {
  variant?: 'default' | 'settings';
}

export function BookSelector({ variant = 'default' }: BookSelectorProps) {
  const bookMetas = useAppStore((s) => s.bookMetas);
  const currentBook = useAppStore((s) => s.currentBook);
  const settings = useAppStore((s) => s.settings);
  const selectBook = useAppStore((s) => s.selectBook);
  const importBook = useAppStore((s) => s.importBook);
  const deleteBook = useAppStore((s) => s.deleteBook);

  const selectedMeta = bookMetas.find((b) => b.id === settings.selectedBookId);
  const canDelete = selectedMeta?.deletable ?? false;

  return (
    <div className={variant === 'settings' ? styles.settingsWrap : styles.wrapper}>
      <div className={styles.row}>
        <select
          className={styles.select}
          value={settings.selectedBookId ?? ''}
          onChange={(e) => {
            const meta = bookMetas.find((b) => b.id === e.target.value);
            if (meta) selectBook(meta);
          }}
        >
          <option value="" disabled>
            选择单词书
          </option>
          {bookMetas.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}（{b.count} 词）
            </option>
          ))}
        </select>
        <button className={styles.importBtn} onClick={importBook} title="导入单词书">
          <Upload size={15} />
        </button>
        <button
          className={`${styles.importBtn} ${styles.deleteBtn}`}
          onClick={deleteBook}
          disabled={!canDelete}
          title={canDelete ? '删除当前单词书' : '内置单词书不可删除'}
        >
          <Trash2 size={15} />
        </button>
      </div>
      {currentBook && (
        <div className={styles.progress}>
          共 {currentBook.words.length} 个单词
          {!canDelete && selectedMeta && (
            <span className={styles.builtinTag}> · 内置</span>
          )}
        </div>
      )}
    </div>
  );
}
