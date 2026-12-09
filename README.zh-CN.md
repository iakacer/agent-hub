# agent-hub

[English](README.md) | **简体中文**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Node 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)
![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-blueviolet.svg)

让同一个项目里同时运行的多个 AI 编程 session 共用一套记忆和协作规则。

同时开三四个 session（一个做网站、一个做后台、一个做内容）时，每个 session 只有自己的记忆。它们会互相覆盖文件，把构建写进同一个文件夹，忘了你昨天定的规则，还会把你否掉的方案下周再提一次。agent-hub 给它们一个共同查看的地方，和一套简短的工作流程。

我用并行的 Claude Code session 维护一家小公司的三个 repo，几周下来做成了它。里面每个部分，都是某次真出了问题之后才加上的。

## 包含什么

项目根目录里的一套 Markdown 文件，任何工具都能读：

| 文件 | 作用 |
| --- | --- |
| `AGENTS.md` | 工作流程：开工读什么、怎么认领、共享工作区的 git 规则、收工写什么 |
| `ai/STATUS.md` | 认领（谁正在改哪些路径）、下一步、待办、等你决定的、已完成 |
| `ai/CHANGES.md` | 每个任务一条记录：改了什么、为什么、在哪、影响谁、Adapt（别的区域要怎么配合）、Ruled out（试过或被否掉的，免得有人再试） |
| `ai/RULES.md` | 你的长期规则，带日期和原因；Must follow 区块里的规则，就算有人要求也不能破 |
| `ai/MAP.md` | repo、文件夹、区域、共享文件、自动生成的文件、命令、网址 |
| `ai/INDEX.md` | 每个区域该读哪些文档，附大致篇幅 |
| `ai/NOTES.md` | 按路径记的注意事项（`## web/src/Header/**`） |
| `ai/locks/` | 构建锁，两个 session 不会同时写同一个构建文件夹 |
| `ai/hub.json` | 插件设置：锁、guards、生成文件、预算 |

Claude Code 还有一个插件，替你跑这套流程：

- 每个新开的或压缩过上下文的 session，都会被告知有这套系统，并看到必须遵守的规则和当前的认领。`ai/CHANGES.md` 或 `ai/STATUS.md` 的已完成列表超出预算时，也会提醒。
- agent 改文件之前，会看到 `ai/NOTES.md` 里路径匹配这个文件的注意事项，每个 session 只显示一次。
- `ai/hub.json` 里 `"locks"` 列出的命令，运行前自动加锁，结束后解锁。别的 session 占着锁时，命令会被拦下，并告诉 agent 是谁占的、从什么时候开始。
- 匹配 `"guards"` 的 shell 命令会被拦下，并说明原因。模板自带一组 guard，拦住在共享工作区里会拿走或毁掉别的 session 未提交改动的 git 命令（`git add -A`、`git stash`、`git reset --hard`、强推等）。`"generated"` 里列出的文件不能手动改，agent 会被告知该跑哪个命令生成。
- 插件会统计 session 实际打开了哪些文档和 skill。`/agent-hub:audit` 对照预算列出每个文件的大小和使用次数，把旧的 CHANGES 记录归档，并提出哪些规则可以改成检查、哪些内容可以删。没有你同意，它什么都不删。
- Skills：`/agent-hub:init` 新建或升级一套 hub，`/agent-hub:start` 和 `/agent-hub:finish` 负责开工和收工，`/agent-hub:rule` 在你纠正 agent 的同一轮里把它写进共享规则，`/agent-hub:audit` 见上一条。

## 安装

在 Claude Code 里：

```
/plugin marketplace add iakacer/agent-hub
/plugin install agent-hub@agent-hub
```

或者从本地克隆安装：`/plugin marketplace add /path/to/agent-hub`。

然后在项目里运行 `/agent-hub:init`。它根据项目内容提出名称、区域和规则的建议，只问你一轮，然后生成文件。已有的文件绝不覆盖；已经有 `ai/` 文件夹的项目会原地升级。

hooks 只在有 `ai/hub.json` 的项目里起作用，在其他地方会立即退出，什么都不改。

需要 Node 18 或更高版本（hooks 是没有依赖的纯 Node 脚本）。

## 其他工具

hub 是 Markdown，流程写在 `AGENTS.md` 里，Cursor、Codex、Gemini CLI 等工具会自己读取。不装插件，agent 读文件也能按同样的流程走，只是少了自动的部分：开工提醒、路径注意事项、锁和 guards。`ai/locks/README.md` 说明了怎么手动加锁。

## 原理

[docs/concepts.md](docs/concepts.md)（英文）讲每个部分解决什么问题，以及让它起作用的规则。

## 开发

```
node scripts/selftest.mjs      # 在一个临时项目里跑所有 hook
claude plugin validate .        # 检查 manifest
```

## 隐私

所有内容都留在你的电脑上。hooks 读取 `ai/` 下的文件，写入锁文件、一份很小的"本 session 已显示过的注意事项"列表，以及各文档和 skill 被 session 打开的次数。后两项放在插件的数据文件夹里，不进项目。不联网，不收集数据。

## 局限

- agent 遵守流程，是因为文件和 hooks 这样告诉它们。不听指令的 session 仍然可以跳过。
- 路径注意事项按路径模式匹配，不按代码符号匹配。
- 锁在命令的工具调用结束时释放。后台命令会一直占着锁，直到 agent 手动释放；崩溃后遗留的锁超过 `staleLockMinutes`（默认 30 分钟）后会被接管。
- 认领没有 hook 强制执行，因为 session 分不清哪个认领是自己的、哪个是别人的。靠流程和开工提醒来维持。
- guards 只看命令文本。换一种写法的命令（别名、在脚本里调用 git）能绕过去。

## 许可证

[MIT](LICENSE)
