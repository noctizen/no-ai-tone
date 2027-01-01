# no-ai-tone

[English](README.md)

[markdownlint](https://github.com/DavidAnson/markdownlint) 的自定义规则，用来指出 Markdown 里读起来像“AI 写完没改过”的排版习惯和套话。支持英文和中文（简体、繁体）。每条报告都是一个提示，带有位置和理由，改不改由你决定。

- **这不是 AI 检测器。** 它只看文风，无法判断文章是谁写的。人也会这样写。
- 它不是用来绕过 AI 检测的工具。

## 示例

```markdown
## Features

- **Fast**: starts in a second
- **Small**: one file
- **Private**: your notes stay on your disk
- **Simple**: one command

No account, no cloud, no telemetry.

备份的重要性不言而喻。
```

markdownlint-cli2 的真实输出（已折行，省略了引用的原文）：

```text
sample.md:3:1 error no-ai-tone-bold-labels Most items of a list start with a bold label
  [4 of 4 items start with a bold label. Write plain sentences, or use a table or headings.]
sample.md:8:1 error no-ai-tone-phrases Formulaic phrase that reads like unedited AI output
  [no-x-no-y: A row of things it does not have is an advertising rhythm. Say what it does.]
sample.md:10:4 error no-ai-tone-phrases Formulaic phrase that reads like unedited AI output
  [goes-without-saying: 说了不言而喻，就不必说；要说，就写出理由。]
```

## 规则

| 规则 | 报告内容 | 适合哪里 |
| --- | --- | --- |
| `no-ai-tone-bold-labels` | 4 项以上的列表，至少 80% 的项目以粗体标签开头，如 `**快速**：文字` 或 `**快速。** 文字` | 现在的项目 README |
| `no-ai-tone-emoji` | 标题或列表项开头的装饰性表情符号，同一文件出现 3 次才报告。有含义的标记除外，如 ✅、⚠️、⭐、色块和国旗 | 现在的部分 README |
| `no-ai-tone-phrases` | [languages](languages) 目录里列出的套话 | `No X, no Y` 和 `无需 X、无需 Y` 见于现在的 README；其余条目主要能找到旧聊天模型的文字和直接贴上的聊天回答 |

会跳过：代码、数学公式、HTML 注释和 HTML 块（如 `<div>`）、链接地址、front matter、引用块。

## 快速开始

需要 Node.js 22 或更新的版本。这个包还没有发布到 npm，下面的步骤从 [GitHub 发布页](https://github.com/noctizen/no-ai-tone/releases)安装。

npm 12 默认拒绝从网址安装的包，要由项目自己允许。在 `package.json` 旁边的 `.npmrc` 里加上这一行（没有就新建），并提交到仓库。它放行你自己的 `package.json` 里列出的网址，不包括其他包带进来的网址：

```ini
allow-remote=root
```

使用 markdownlint-cli2：

```sh
npm install --save-dev markdownlint-cli2 https://github.com/noctizen/no-ai-tone/releases/download/v0.1.0/no-ai-tone-0.1.0.tgz
```

把下面的内容写进 `.markdownlint-cli2.jsonc`。它只打开这几条规则，不打开 markdownlint 自带的规则：

```json
{
  "customRules": ["no-ai-tone"],
  "config": { "default": false, "no-ai-tone": true }
}
```

然后运行下面的命令，它会跳过 `node_modules`：

```sh
npx markdownlint-cli2 "**/*.md" "#**/node_modules"
```

想关掉某一条规则，就在 `config` 里加上，例如 `"no-ai-tone-emoji": false`。

自动生成的更新日志（`* **core:** fix crash`）会被当成粗体标签报告。想跳过它们，就在命令里加上 `"#**/CHANGELOG.md"`；用 markdownlint-cli 时加 `--ignore "**/CHANGELOG.md"`。

### markdownlint-cli

先照上面写好 `.npmrc`，再把 `{ "default": false, "no-ai-tone": true }` 写进 `.markdownlint.json`，然后运行：

```sh
npm install --save-dev markdownlint-cli https://github.com/noctizen/no-ai-tone/releases/download/v0.1.0/no-ai-tone-0.1.0.tgz
npx markdownlint --rules no-ai-tone --ignore "**/node_modules/**" "**/*.md"
```

**VS Code**（未测试）：[markdownlint 扩展](https://github.com/DavidAnson/vscode-markdownlint)会读取同一个 `.markdownlint-cli2.jsonc`，按理也能显示提示。

## 选项

写在 `.markdownlint.json` 里，或者 `.markdownlint-cli2.jsonc` 的 `config` 部分：

```json
{
  "default": false,
  "no-ai-tone": true,
  "no-ai-tone-phrases": { "languages": ["zh"], "allow": ["lets-dive-in"], "severity": "warning" },
  "no-ai-tone-bold-labels": { "min_items": 6 }
}
```

- `languages`：使用哪些语言文件，默认全部。
- `allow`：要忽略的条目 id，也就是报告方括号里的第一个词。
- `min_items`：列表至少有多少项才检查，默认 4。
- `severity` 是 markdownlint 自带的设置。设为 `"warning"` 后，报告不会让构建失败。已在 0.42.2 上测试。

选项或 id 写错时会直接报错。只想关掉某一处时，用 markdownlint 自带的注释，例如 `<!-- markdownlint-disable-line no-ai-tone-phrases -->`。

## 在项目 README 里能找到什么

下表是至少有一条报告的文件比例。这些 GitHub README 在规则定稿之前没有打开过。“新”是 2026 年 6 到 7 月创建的仓库，“旧”是最后一次推送在 2013 到 2018 年的仓库，早于 ChatGPT。我们不知道新文件里哪些是用 AI 写的，所以这张表说明的是写法变了，不是识别率。

| README | 文件数 | 粗体标签 | 表情符号 | 套话 | 任一规则 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 英文，新 | 442 | 53.6% | 15.6% | 20.8% | 64.3% |
| 英文，旧 | 196 | 3.1% | 0% | 1.5% | 4.6% |
| 中文，新 | 397 | 53.9% | 27.7% | 3.0% | 62.0% |
| 中文，旧 | 161 | 1.2% | 0% | 1.2% | 2.5% |

除去 `No X, no Y` 和 `无需 X、无需 Y` 这类条目，出现套话的新文件很少：英文 2.0%，中文 0.3%。套话更适合检查聊天回答：早期 ChatGPT 的回答里，英文有 18.4%、中文有 6.0% 出现套话，人写的是 1.0% 和 0.7%（[HC3](https://huggingface.co/datasets/Hello-SimpleAI/HC3) 和 [HC3-Chinese](https://huggingface.co/datasets/Hello-SimpleAI/HC3-Chinese)）。GPT-4.1 mini 是 3.5% 和 1.0%（[WildChat-4.8M](https://huggingface.co/datasets/allenai/WildChat-4.8M)）。

## 误报有多少

下表是每 1,000 个非空行的报告数（代码也算行数），来自 28 个项目在 2022-11-01 之前的文档，目标是不超过 0.5。中文行不到 10% 的中文项目文件已先用单独的步骤去掉，再用 `scripts/measure.mjs` 统计。“留出”的项目起初没有用来调整，但看过结果之后又改过一些规则。项目名单见[英文版](README.md#how-often-it-is-wrong)。

| 文档 | 行数 | 套话 | 表情符号 | 粗体标签 |
| --- | ---: | ---: | ---: | ---: |
| 英文，调整用 | 121,088 | 0.07 | 0.14 | 0.31 |
| 英文，留出 | 45,497 | 0.20 | 0 | 0.07 |
| 简体，调整用 | 99,979 | 0.10 | 0.09 | 0.17 |
| 简体，留出 | 52,180 | 0.11 | 0 | 0.02 |
| 繁体，调整用 | 23,216 | 0.04 | 0 | 0.09 |
| 繁体，留出 | 41,711 | 0.05 | 0 | 0 |

## 限制

- 跨行的短语，以及中间夹着链接或代码的短语，找不到。
- `No changes, no commit.` 这类普通短句也会被报告，因为它们和广告语的写法一样。
- “no” 在西班牙语和葡萄牙语里是常用词。检查这两种语言的文章时，请设置 `"languages": ["zh"]`，这样会关掉英文套话。
- 在 markdownlint 0.38.0 到 0.42.2 上测试过。

## 参与

添加短语或新语言只需要改一个数据文件，不用写代码。做法见 [CONTRIBUTING.md](CONTRIBUTING.md)（英文）。

许可证：[MIT](LICENSE)
