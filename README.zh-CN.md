# agent-hub

[English](README.md) | **简体中文**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Node 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)
![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-blueviolet.svg)

让同一个项目里同时运行的多个 AI 编程 session 共用一套记忆和协作规则。

同时开三四个 session（一个做网站、一个做后台、一个做内容）时，每个 session 只有自己的记忆。结果是：互相覆盖文件、两个构建写进同一个文件夹、忘了你昨天定的规则、你否掉的方案下周又被提出来。agent-hub 给它们一个共同查看的地方，和一套简短的工作流程。

它来自用并行 Claude Code session 维护一家小公司三个 repo 的几周实际运行。里面每一条规则都对应一次真实出过的问题。

## 包含什么

**项目根目录里的一套 Markdown 文件**（任何工具都能读）：

| 文件 | 作用 |
| --- | --- |
| `AGENTS.md` | 工作流程：开工读什么、怎么认领、共享工作区的 git 规则、收工写什么 |
| `ai/STATUS.md` | 认领（谁正在改哪些路径）、下一步、待办、等你决定的、已完成 |
| `ai/CHANGES.md` | 每个任务一条记录：改了什么、为什么、在哪、影响谁、**Adapt**（别的区域要怎么配合）、**Ruled out**（试过或被否掉的，防止重复尝试） |
| `ai/RULES.md` | 你的长期规则，带日期和原因；**Must follow** 区块里是任何情况下都不能破的规则，即使被要求也不行 |
| `ai/MAP.md` | repo、文件夹、区域、共享文件、自动生成的文件、命令、网址 |
| `ai/INDEX.md` | 每个区域该读哪些文档，附大致篇幅 |
| `ai/NOTES.md` | 按路径记的注意事项（`## web/src/Header/**`） |
| `ai/locks/` | 构建锁，保证两个 session 不会写同一个构建文件夹 |
| `ai/hub.json` | 插件设置：哪些命令要加哪个锁 |

**Claude Code 插件**，把流程自动化：

- **开工时**：每个新的或压缩过上下文的 session 都会被告知有这套系统，并看到必须遵守的规则和当前的认领。
- **改文件前**：`ai/NOTES.md` 里路径匹配的注意事项会在 agent 改这个文件之前显示，每个 session 只显示一次。
- **构建锁**：`ai/hub.json` 里列出的命令会在运行前自动加锁、结束后解锁。别的 session 占着锁时，命令会被拦下，并说明是谁占的、从什么时候开始。
- **Skills**：`/agent-hub:init`（新建或升级一套 hub）、`/agent-hub:start`、`/agent-hub:finish`、`/agent-hub:rule`（你纠正 agent 时，当场写进共享规则）、`/agent-hub:audit`（统计给 agent 看的文字有多大、有没有被读、是否超预算，并提出可以改成检查或删掉的内容）。

## 安装

在 Claude Code 里：

```
/plugin marketplace add iakacer/agent-hub
/plugin install agent-hub@agent-hub
```

或者从本地克隆安装：`/plugin marketplace add /path/to/agent-hub`。

然后在项目里运行 `/agent-hub:init`。它会根据项目内容先提出名称、区域和规则的建议，只问你一轮，然后生成文件。已有的文件绝不覆盖；已经有 `ai/` 文件夹的项目会在原地升级。

hooks 只在有 `ai/hub.json` 的项目里起作用，其他地方会立即退出，什么都不改。

需要 Node 18 或更高版本（hooks 是没有依赖的纯 Node 脚本）。

## 其他工具

hub 是 Markdown，流程写在 `AGENTS.md` 里，Cursor、Codex、Gemini CLI 等工具会自动读取。不装插件只会少掉自动的部分（开工提醒、路径注意事项、自动加锁），系统本身照常可用：agent 读文件就能按同样的流程走，`ai/locks/README.md` 说明了怎么手动加锁。

## 原理

见 [docs/concepts.md](docs/concepts.md)（英文）：每个部分解决什么问题，以及让它真正起作用的规则。

## 开发

```
node scripts/selftest.mjs      # 在一个临时项目里跑所有 hook
claude plugin validate .        # 检查 manifest
```

## 隐私

所有内容都留在你的项目文件夹里。hooks 读取 `ai/` 下的文件，写入锁文件、一份很小的“本 session 已显示过的注意事项”列表，以及各文档和 skill 被 session 打开的次数（后两项在插件的数据文件夹里，不进项目）。不联网，不收集数据。

## 局限

- agent 遵守流程，是因为文件和 hooks 告诉它们要这样做。不听指令的 session 仍然可以跳过。
- 路径注意事项按路径模式匹配，不按代码符号匹配。
- 锁在命令的工具调用结束时释放。后台命令会一直占着锁，直到 agent 手动释放；崩溃后遗留的锁超过 `staleLockMinutes`（默认 30 分钟）后会被接管。
- 认领没有 hook 强制执行：session 分不清哪个认领是自己的、哪个是别人的。靠流程和开工提醒来维持。

## 能检查的就不靠文字

机器能检查的规则就交给检查：`ai/hub.json` 里的 `"guards"` 会拦下绝不能运行的 shell 命令（模板自带共享工作区的 git 规则），`"generated"` 会拦下对脚本生成文件的手动修改。插件还会统计 session 实际打开了哪些文档和 skill，`"budgets"` 让每个 session 都要读的文件保持精简。`/agent-hub:audit` 显示大小、使用情况和预算，把旧的 CHANGES 记录归档，并提出可以改成检查或删掉的内容；没有你同意，它什么都不删。

## 许可证

[MIT](LICENSE)
