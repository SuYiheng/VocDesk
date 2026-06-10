/**
 * 国内网络下 Electron 二进制可能下载失败，使用 npmmirror 镜像并重试安装。
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const electronDir = path.join(__dirname, '..', 'node_modules', 'electron');
const electronExe = path.join(electronDir, 'dist', 'electron.exe');

if (fs.existsSync(electronExe)) {
  process.exit(0);
}

const env = {
  ...process.env,
  ELECTRON_MIRROR: 'https://npmmirror.com/mirrors/electron/',
  force_no_cache: 'true',
};

const result = spawnSync(process.execPath, ['install.js'], {
  cwd: electronDir,
  env,
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
