/**
 * 从 KyleBing/english-vocabulary 下载真实词库到 VocBook 目录
 */
const https = require('https');
const fs = require('fs');
const path = require('path');

const VOC_BOOK_DIR = path.join('C:', 'Users', 'DELL PRO 14', 'Desktop', 'VocBook');
const BASE = 'https://raw.githubusercontent.com/KyleBing/english-vocabulary/master/';

const FILES = [
  { local: '1-初中-顺序.json', remote: 'json_original/json-simple/ChuZhong_3.json' },
  { local: '4-CET6-顺序.json', remote: 'json_original/json-simple/CET6_1.json' },
  { local: '5-考研-顺序.json', remote: 'json_original/json-simple/KaoYan_1.json' },
  { local: '6-托福-顺序.json', remote: 'json_original/json-simple/CET6_3.json' },
  { local: '7-SAT-顺序.json', remote: 'json_original/json-simple/SAT_2.json' },
  { local: '3 四级-乱序.txt', remote: '3 %E5%9B%9B%E7%BA%A7-%E4%B9%B1%E5%BA%8F.txt' },
  { local: '6 托福-乱序.txt', remote: '6 %E6%89%98%E7%A6%8F-%E4%B9%B1%E5%BA%8F.txt' },
  { local: '3-四级-顺序.json', remote: 'json_original/json-simple/CET4_1.json' },
  { local: '3-四级-顺序2.json', remote: 'json_original/json-simple/CET4_2.json' },
  { local: '3-四级-顺序3.json', remote: 'json_original/json-simple/CET4_3.json' },
];

function download(url, retries = 5) {
  return new Promise((resolve, reject) => {
    const attempt = (left) => {
      https
        .get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            download(new URL(res.headers.location, url).href, left).then(resolve).catch(reject);
            return;
          }
          const chunks = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () => {
            const buf = Buffer.concat(chunks);
            if (res.statusCode !== 200 || buf.length < 100) {
              if (left > 0) setTimeout(() => attempt(left - 1), 2000);
              else reject(new Error(`HTTP ${res.statusCode}, size ${buf.length}`));
              return;
            }
            if (buf.toString('utf8', 0, 15).includes('<!DOCTYPE')) {
              if (left > 0) setTimeout(() => attempt(left - 1), 2000);
              else reject(new Error('Got HTML instead of data'));
              return;
            }
            resolve(buf);
          });
        })
        .on('error', (e) => {
          if (left > 0) setTimeout(() => attempt(left - 1), 2000);
          else reject(e);
        });
    };
    attempt(retries);
  });
}

async function main() {
  if (!fs.existsSync(VOC_BOOK_DIR)) fs.mkdirSync(VOC_BOOK_DIR, { recursive: true });
  for (const f of FILES) {
    const dest = path.join(VOC_BOOK_DIR, f.local);
    process.stdout.write(`下载 ${f.local} ... `);
    try {
      const buf = await download(BASE + f.remote);
      fs.writeFileSync(dest, buf);
      console.log(`完成 (${buf.length} bytes)`);
    } catch (e) {
      console.log(`失败: ${e.message}`);
    }
  }
}

main();
