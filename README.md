# DesktopVoc 桌面背单词

轻量级桌面背单词工具，支持单词书选择、发音、生词本与艾宾浩斯复习、窗口置顶与自定义背景。

## 功能

- **单词书**：内置示例词书，支持导入 JSON；兼容 [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary) 等常见格式
- **学习模式**：每次显示一个单词，点击或按空格显示释义、例句并自动朗读
- **导航**：← → 切换单词，S 键加入生词本
- **复习模式**：生词本按艾宾浩斯曲线安排复习（5分钟 → 30分钟 → 12小时 → 1天 → 2天 → 4天 → 7天 → 15天 → 30天）
- **界面**：可置顶/跟随桌面；背景支持透明、纯色、图片，纯色与图片可调节透明度

## 快速开始

```bash
npm install
npm run electron:dev
```

打包：

```bash
npm run electron:build
```

## 单词书格式

### 推荐格式（原生）

```json
{
  "name": "我的词书",
  "words": [
    {
      "word": "hello",
      "phonetic": "/həˈloʊ/",
      "translation": "int. 你好",
      "examples": [
        { "en": "Hello, world!", "zh": "你好，世界！" }
      ]
    }
  ]
}
```

### 兼容格式

也支持纯数组或 KyleBing 词库格式（`translations`、`phrases`、`usphone` 等字段）。

将 JSON 文件放入 `wordbooks/` 目录，或在应用内点击导入按钮。

## 推荐词库资源

| 资源 | 说明 |
|------|------|
| [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary) | 四六级、考研、托福、SAT 等，JSON 格式 |
| [cuttlin/Vocabulary-of-CET-4](https://github.com/cuttlin/Vocabulary-of-CET-4) | 四级词库 TXT/JSON |

下载后将 JSON 复制到 `wordbooks/` 或通过应用导入即可。

## 快捷键

| 按键 | 功能 |
|------|------|
| 空格 / 回车 | 显示释义并发音 |
| ← / → | 上一个 / 下一个单词 |
| S | 加入生词本 |
| 1 / 2 | 复习时：记住了 / 忘了 |
