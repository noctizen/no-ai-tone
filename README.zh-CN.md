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
      "allow": ["worth-noting"],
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
“留出”的项目只在词表定稿后测量过一次。

| 文本 | 行数 | 套话 | 表情符号 |
| --- | ---: | ---: | ---: |
| 英文，调整用 | 121,088 | 0.07 | 0.14 |
| 英文，留出 | 45,497 | 0.18 | 0 |
| 简体，调整用 | 46,455 | 0.13 | 0.19 |
| 简体，留出 | 53,524 | **0.67** | 0 |
| 繁体，调整用 | 23,216 | 0.09 | 0 |
| 繁体，留出 | 41,711 | 0.17 | 0 |

**简体中文没有达到目标。** 留出部分的 36 条报告全部来自同一本教材 `d2l-zh`，多数属于
`worth-noting` 和 `in-summary` 两个条目。如果你常写长篇讲解，可以把它们加进 `allow`。

项目名单见[英文版](README.md#how-often-it-is-wrong)。

它能抓到东西吗？从 [HC3](https://huggingface.co/datasets/Hello-SimpleAI/HC3-Chinese)
数据集里每种语言随机抽 4,000 个问题，至少有一条报告的回答占：

| 回答 | 人类 | ChatGPT |
| --- | ---: | ---: |
| 英文 | 1.0% | 18.4% |
| 中文 | 0.5% | 6.1% |

也就是说，大多数 AI 回答不会触发报告。HC3 是早期 ChatGPT 的问答文本，更新的模型和
其他类型的文本没有测过。

## 限制

- 跨行的短语找不到。
- 在 markdownlint 0.38.0 到 0.42.2 上测试过。
- 试过第三条规则：列表每一项都以粗体标签开头。人写的文档里这种列表太多，所以去掉了。

## 参与

添加短语或新语言只需要改一个数据文件，不用写代码。做法见
[CONTRIBUTING.md](CONTRIBUTING.md)（英文）。告诉我们哪里误报也同样有用。

许可证：[MIT](LICENSE)
