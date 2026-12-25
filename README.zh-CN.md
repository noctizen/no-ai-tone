# markdownlint-rule-ai-tone

[English](README.md)

[markdownlint](https://github.com/DavidAnson/markdownlint) 的自定义规则，用来指出
Markdown 里读起来像“AI 写完没改过”的套话和装饰性表情符号。支持英文和中文（简体、繁体）。

每条报告都是一个提示，带有位置和理由，改不改由你决定。

- 它只看文风，**无法判断文章是谁写的**。人也会用这些说法。
- 它不是用来绕过 AI 检测的工具。

## 示例

`sample.md`：

```markdown
In today's fast-paced world, builds must be quick. Let's dive in!

在当今数字化时代，备份的重要性不言而喻。
```

markdownlint-cli2 一共给出四条报告，下面是其中两条（长行已折行）：

```text
sample.md:1:1 error ai-tone-phrases Formulaic phrase that reads like unedited AI output
  [todays-world: A stock opening that fits any subject. Start with yours.]
  [Context: "In today's fast-paced world"]
sample.md:3:13 error ai-tone-phrases Formulaic phrase that reads like unedited AI output
  [goes-without-saying: 说了不言而喻，就不必说；要说，就写出理由。]
  [Context: "重要性不言而喻"]
```

## 规则

| 规则 | 报告内容 |
| --- | --- |
| `ai-tone-phrases` | [languages](languages) 目录里列出的套话 |
| `ai-tone-emoji` | 标题或列表项开头的装饰性表情符号，同一文件出现 3 次才报告。✅、❌、⚠️ 等状态标记除外 |

代码、HTML 注释、链接地址、front matter 和引用块都会跳过。

## 安装

需要 Node.js 22 或更新的版本。

### markdownlint-cli2

```sh
npm install --save-dev markdownlint-cli2 markdownlint-rule-ai-tone
```

把下面的内容写进 `.markdownlint-cli2.jsonc`，然后运行 `npx markdownlint-cli2 "**/*.md"`：

```json
{
  "customRules": ["markdownlint-rule-ai-tone"]
}
```

### markdownlint-cli

```sh
npm install --save-dev markdownlint-cli markdownlint-rule-ai-tone
npx markdownlint --rules markdownlint-rule-ai-tone "**/*.md"
```

**VS Code**（未测试）：[markdownlint 扩展](https://github.com/DavidAnson/vscode-markdownlint)
会读取同一个 `.markdownlint-cli2.jsonc`，按理也能显示提示。

## 选项

写在 markdownlint 的配置里。对 `.markdownlint-cli2.jsonc` 来说，就是 `config` 部分：

```json
{
  "customRules": ["markdownlint-rule-ai-tone"],
  "config": {
    "ai-tone-phrases": {
      "languages": ["zh"],
      "allow": ["lets-dive-in"],
      "severity": "warning"
    },
    "ai-tone-emoji": false
  }
}
```

- `languages`：使用哪些语言文件，默认全部。
- `allow`：要忽略的条目 id，也就是报告方括号里的第一个词。
- `severity` 是 markdownlint 自带的设置。设为 `"warning"` 后，报告不会让构建失败。
  已在 markdownlint 0.42.2 上测试。

只想关掉某一处时，用 markdownlint 自带的注释，例如
`<!-- markdownlint-disable-line ai-tone-phrases -->`。

## 误报有多少

用 `scripts/measure.mjs` 测量 ChatGPT 出现之前的文档（提交日期早于 2022-11-01）。
数字是每 1,000 个非空行的报告数，代码块也算在行数里；中文行不到 10% 的中文项目文件已排除。套话规则的目标是不超过 0.5。
“留出”的项目在词表定稿前一直没有看过。

| 文本 | 行数 | 套话 | 表情符号 |
| --- | ---: | ---: | ---: |
| 英文，调整用 | 121,088 | 0.07 | 0.14 |
| 英文，留出 | 45,497 | 0.18 | 0 |
| 简体，调整用 | 99,979 | 0.09 | 0.09 |
| 简体，留出 | 52,180 | 0.17 | 0 |
| 繁体，调整用 | 23,216 | 0.09 | 0 |
| 繁体，留出 | 41,711 | 0.10 | 0 |

简体中文第一次测量没有达标：0.67，全部来自同一本教材。之后删掉了两个属于普通用语的条目，
把那一轮的项目改作调整用，再用三本没用过的书测量了一次。繁体项目随后也重新测量。

项目名单见[英文版](README.md#how-often-it-is-wrong)。

它能抓到东西吗？下面是至少有一条套话报告的回答所占比例，样本来自
[HC3](https://huggingface.co/datasets/Hello-SimpleAI/HC3-Chinese) 和
[WildChat-4.8M](https://huggingface.co/datasets/allenai/WildChat-4.8M)：

| 回答来自 | 英文 | 中文 |
| --- | ---: | ---: |
| 人类（HC3） | 1.0% | 0.5% |
| 早期 ChatGPT（HC3） | 18.4% | 5.9% |
| GPT-3.5 Turbo | 15.0% | 10.0% |
| GPT-4 和 GPT-4 Turbo | 17.4% | 9.3% |
| GPT-4o | 9.5% | 1.8% |
| GPT-4o mini | 6.1% | 9.2% |
| o1-preview 和 o1-mini | 15.5% | 16.8% |
| GPT-4.1 mini | 3.5% | 1.0% |

大多数 AI 回答不会触发报告。每个数字基于 2,000 到 4,000 条回答，但中文的 GPT-4、GPT-4o mini、
GPT-4.1 mini 和 o1 只有 589、368、480 和 143 条。各行的篇幅和话题并不相同。

## 限制

- 跨行的短语找不到。
- 在 markdownlint 0.38.0 到 0.42.2 上测试过。
- 试过第三条规则：列表每一项都以粗体标签开头。人写的文档里这种列表太多，所以去掉了。

## 参与

添加短语或新语言只需要改一个数据文件，不用写代码。做法见
[CONTRIBUTING.md](CONTRIBUTING.md)（英文）。告诉我们哪里误报也同样有用。

许可证：[MIT](LICENSE)
