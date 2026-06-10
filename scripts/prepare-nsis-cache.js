/**
 * 国内网络下预下载 electron-builder 所需的 NSIS 工具到本地缓存
 */
const https = require('https');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const CACHE = path.join(process.env.LOCALAPPDATA, 'electron-builder', 'Cache');
const GH_PROXY = 'https://ghproxy.net/';

const ARTIFACTS = [
  {
    dir: 'nsis',
    file: 'nsis-3.0.4.1.7z',
    folder: 'nsis-3.0.4.1',
    url: 'https://github.com/electron-userland/electron-builder-binaries/releases/download/nsis-3.0.4.1/nsis-3.0.4.1.7z',
  },
  {
    dir: 'nsis',
    file: 'nsis-resources-3.4.1.7z',
    folder: 'nsis-resources-3.4.1',
    url: 'https://github.com/electron-userland/electron-builder-binaries/releases/download/nsis-resources-3.4.1/nsis-resources-3.4.1.7z',
  },
];

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        file.close();
        fs.unlinkSync(dest);
        download(res.headers.location, dest).then(resolve).catch(reject);
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      res.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve(fs.statSync(dest).size);
      });
    });
    req.on('error', reject);
    req.setTimeout(120000, () => req.destroy(new Error('timeout')));
  });
}

function find7za() {
  const candidates = [
    path.join(__dirname, '..', 'node_modules', '7zip-bin', 'win', 'x64', '7za.exe'),
    path.join(__dirname, '..', 'node_modules', 'app-builder-bin', 'win', 'x64', '7za.exe'),
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function extract7z(archive, outDir) {
  const seven = find7za();
  if (!seven) throw new Error('未找到 7za.exe');
  fs.mkdirSync(outDir, { recursive: true });
  const r = spawnSync(seven, ['x', '-bd', `-o${outDir}`, archive], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`解压失败: ${archive}`);
}

async function prepare(artifact) {
  const cacheDir = path.join(CACHE, artifact.dir);
  const archive = path.join(cacheDir, artifact.file);
  const outDir = path.join(cacheDir, artifact.folder);
  fs.mkdirSync(cacheDir, { recursive: true });

  if (fs.existsSync(outDir) && fs.readdirSync(outDir).length > 0) {
    console.log(`已存在 ${artifact.folder}，跳过`);
    return;
  }

  if (!fs.existsSync(archive) || fs.statSync(archive).size < 10000) {
    console.log(`下载 ${artifact.file} ...`);
    try {
      await download(GH_PROXY + artifact.url, archive);
    } catch {
      await download(artifact.url, archive);
    }
    console.log(`  完成 (${fs.statSync(archive).size} bytes)`);
  }

  console.log(`解压 ${artifact.file} ...`);
  if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
  extract7z(archive, outDir);
  console.log(`  -> ${outDir}`);
}

async function main() {
  try {
    require.resolve('7zip-bin');
  } catch {
    console.log('安装 7zip-bin ...');
    spawnSync('npm', ['install', '7zip-bin', '--no-save'], {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
      shell: true,
    });
  }

  for (const a of ARTIFACTS) {
    await prepare(a);
  }
  console.log('NSIS 缓存准备完成');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
