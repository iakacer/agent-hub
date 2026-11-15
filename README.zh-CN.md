# agent-hub（中文说明）

让同一个项目里同时运行的多个 AI 编程 session 共用一套记忆和协作规则。从一个实际项目的运行里提炼出来，里面每一条规则都对应一次真实出过的问题。

## 它解决什么问题

同时开几个 session（一个做网站、一个做后台、一个做内容）时，每个 session 只有自己的记忆。结果是：互相覆盖文件、两个构建写进同一个文件夹、忘了你昨天定的规则、你否掉的方案下周又被提出来。

## 包含什么

**项目根目录里的一套 Markdown 文件**（任何工具都能读）：

| 文件 | 作用 |
| --- | --- |
| `AGENTS.md` | 工作流程：开工读什么、怎么认领、共享 git 的规则、收工写什么 |
| `ai/STATUS.md` | 认领（谁正在改哪些路径）、下一步、待办、等你决定的、已完成 |
| `ai/CHANGES.md` | 每个任务一条记录：改了什么、为什么、在哪、影响谁、**Adapt**（别的区域要怎么配合）、**Ruled out**（试过或被你否掉的，防止重复尝试） |
| `ai/RULES.md` | 你的长期规则，带日期和原因；**Must follow** 区块里是任何情况都不能破的规则 |
| `ai/MAP.md` | repo、文件夹、区域、共享文件、自动生成的文件、命令、网址 |
| `ai/INDEX.md` | 每个区域该读哪些文档 |
| `ai/NOTES.md` | 按路径记的注意事项 |
| `ai/locks/` | 构建锁 |
| `ai/hub.json` | 插件设置：哪些命令要加锁 |

**Claude Code 插件**，把流程自动化：

- **开工时**：自动提醒有这套系统，显示必须遵守的规则和当前的认领。
- **改文件前**：自动显示 `ai/NOTES.md` 里匹配这个路径的注意事项。
- **构建锁**：`hub.json` 里列出的命令会自动加锁和解锁；别的 session 占着锁时，命令会被拦下，并说明是谁占的、占了多久。
- **四个 skill**：
  - `/agent-hub:init`：新建或升级一套 hub
  - `/agent-hub:start`：开工流程
  - `/agent-hub:finish`：收工流程
  - `/agent-hub:rule`：你纠正 agent 时，当场写进共享规则

## 安装

```
/plugin marketplace add iakacer/agent-hub
/plugin install agent-hub@agent-hub
```

然后在项目里运行 `/agent-hub:init`。它会根据项目内容先提出建议，只问你一轮问题，然后生成文件。已有的文件绝不覆盖；已经有 `ai/` 的项目会在原地升级。

没有 `ai/hub.json` 的项目里，hooks 什么都不做。

## 原理

见 [docs/concepts.md](docs/concepts.md)（英文）。
