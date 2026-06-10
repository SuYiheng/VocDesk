/**
 * 构建多邻国词书：
 * 1. duome.eu 多邻国英语课程词汇
 * 2. examword.com 公开 DET 考试词汇
 */
const https = require('https');
const fs = require('fs');
const path = require('path');

const OUT_DIRS = [
  path.join('C:', 'Users', 'DELL PRO 14', 'Desktop', 'VocBook'),
  path.join(__dirname, '..', 'wordbooks'),
];

const CACHE_FILE = path.join(
  process.env.USERPROFILE || '',
  '.cursor',
  'projects',
  'c-Users-DELL-PRO-14-Desktop-DesktopVoc',
  'agent-tools',
  '29b3135e-3075-4f64-9d79-4a6237f780fa.txt'
);

function fetch(url, retries = 3) {
  return new Promise((resolve, reject) => {
    const attempt = (left) => {
      https
        .get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
          let data = '';
          res.on('data', (c) => (data += c));
          res.on('end', () => resolve(data));
        })
        .on('error', (e) => {
          if (left > 0) setTimeout(() => attempt(left - 1), 3000);
          else reject(e);
        });
    };
    attempt(retries);
  });
}

function parseDuome(html) {
  const words = [];
  const seen = new Set();

  // duome.eu HTML 格式
  for (const m of html.matchAll(
    /class="_blue[^"]*">([^<]+)<\/span><span[^>]*>\s*-?\s*([^<]+)<\/span>/gi
  )) {
    addWord(m[1], m[2]);
  }

  // Markdown 缓存格式
  for (const m of html.matchAll(/\*\s+(.+?)\s+\\?-\s+(.+)/g)) {
    addWord(m[1], m[2]);
  }

  function addWord(rawWord, rawTranslation) {
    const word = rawWord.trim();
    const translation = rawTranslation.trim();
    if (!word || !translation || word.length > 80) return;
    if (word === '---' || /^[0-9]+$/.test(word)) return;
    const key = word.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    words.push({ word, translation, examples: [] });
  }

  return words;
}

function parseExamword(html) {
  const words = new Map();
  const listBlock = html.split('Words of Group')[1]?.split('Demonstrate word list style')[0] || '';
  for (const m of listBlock.matchAll(/>([a-z][a-z-]{2,28})</g)) {
    words.set(m[1], { word: m[1], translation: '暂无释义', examples: [] });
  }
  return [...words.values()];
}

async function loadDuomeHtml() {
  try {
    const html = await fetch('https://duome.eu/vocabulary/zh/en');
    if (html.length > 10000) return html;
  } catch {
    /* fallback */
  }
  if (fs.existsSync(CACHE_FILE)) {
    return fs.readFileSync(CACHE_FILE, 'utf-8');
  }
  throw new Error('无法获取 duome.eu 词库');
}

async function main() {
  console.log('抓取 duome.eu 多邻国课程词汇...');
  const duomeHtml = await loadDuomeHtml();
  const courseWords = parseDuome(duomeHtml);
  console.log(`  课程词汇: ${courseWords.length} 条`);

  console.log('抓取 examword DET 词汇...');
  let detWords = [];
  try {
    const detHtml = await fetch('https://www.examword.com/duolingo-list/4000-vocabulary-1');
    detWords = parseExamword(detHtml);
    console.log(`  DET 词汇: ${detWords.length} 条`);
  } catch (e) {
    console.log(`  DET 词汇跳过: ${e.message}`);
  }

  const merged = new Map();
  courseWords.forEach((w) => merged.set(w.word.toLowerCase(), w));
  detWords.forEach((w) => {
    if (!merged.has(w.word)) merged.set(w.word, w);
  });

  const words = [...merged.values()];
  const book = {
    name: '多邻国词书',
    description:
      '含 duome.eu 多邻国英语课程词汇 + examword 公开 DET 词汇。Quizlet/知乎/book118/doc88 需登录或验证码，未能自动抓取。',
    sources: [
      'https://duome.eu/vocabulary/zh/en',
      'https://www.examword.com/duolingo-list/4000-vocabulary-1',
    ],
    words,
  };

  for (const dir of OUT_DIRS) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, '多邻国词书.json');
    fs.writeFileSync(out, JSON.stringify(book, null, 2), 'utf-8');
    console.log(`已写入 ${out}（共 ${words.length} 词）`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
