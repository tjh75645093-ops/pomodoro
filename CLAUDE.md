# CLAUDE.md

This file gives future AI coding sessions the project context, current state, and handoff rules for this workspace.

## Project Overview

项目名称：番茄钟

这是一个浏览器端轻量番茄钟应用。产品目标是让用户打开浏览器即可开始专注计时，通过“25 分钟专注 + 5 分钟休息”的节奏帮助用户建立稳定的工作或学习节奏。

当前项目阶段：

- 已完成 PRD、设计规范、UI 设计文档和开发计划。
- 已完成一个静态 HTML 前端 demo。
- demo 目前主要用于视觉和状态展示，尚未实现真实计时逻辑、路由切换、数据存储和交互功能。

## Important Files

开始任何开发前，请优先阅读：

1. `AGENTS.md`
   - 项目工作区规则。
   - 说明代码、文档、素材、截图、笔记应分别放到哪里。

2. `README.nd`
   - 项目基础说明和目录结构。

3. `docs/PRDs/PRD.md`
   - 产品需求文档。
   - 定义核心功能优先级：专注倒计时、休息倒计时、开始 / 暂停 / 重置、完成提示音、设置保存等。

4. `docs/design-spec.md`
   - 设计规范。
   - 包含配色、字体、间距、圆角、阴影、按钮、卡片、步进器、状态标签、进度圆环等规范。

5. `docs/ui-design.md`
   - UI 设计文档。
   - 定义计时页、设置页、统计页、我的页、关键交互流程、空状态和可访问性要求。

6. `docs/development-plan.md`
   - 后续开发主计划。
   - 每一步都拆成了可独立执行的任务，包含功能目标、涉及文件、实现说明和完成标准。

7. `app/index.html`
   - 当前静态 demo。
   - 包含所有主要页面和核心状态的静态展示。

## Directory Rules

遵守 `AGENTS.md` 中的目录约定：

- 应用代码、脚本、配置、测试代码放入 `app/`。
- 产品文档、需求、开发计划、验收标准放入 `docs/`。
- 设计素材放入 `assets/design/`。
- 缺陷截图放入 `assets/bug/`。
- 参考图、灵感图放入 `assets/reference/`。
- 技术笔记、踩坑记录放入 `notes/`。
- 不要随意移动或删除用户已有文件。

## Current App State

`app/index.html` 是一个单文件静态 demo，已覆盖以下页面和状态：

- 计时页：专注计时中
- 计时页：专注暂停
- 计时页：专注完成
- 计时页：休息中
- 设置页
- 统计页
- 我的页
- 统计空状态

当前 `app/assets/` 中的关键资源：

- `tomato-laptop-transparent.png`
- `tomato-snack-transparent.png`
- `tomato-sweat-transparent.png`
- `tomato-empty.svg`
- `tomato-empty-transparent.svg`

注意：

- 当前 demo 中大量 SVG 图标以内联方式写在 HTML 中。
- 后续功能化时建议按 `docs/development-plan.md` 第 12 步统一整理图标和角色资产。
- 用户非常在意图标大小、粗细、居中、番茄形象透明底和视觉一致性。修改 UI 时要小步验证，不要大范围重写视觉。

## Development Strategy

请严格按 `docs/development-plan.md` 的顺序推进：

1. 项目结构整理与静态基线确认
2. 拆分基础前端文件与设计 Token
3. 建立应用状态模型
4. 页面路由与底部导航
5. 计时器核心引擎
6. 阶段完成与专注 / 休息流转
7. 设置页时长配置
8. 本地数据持久化
9. 统计页
10. 我的页与偏好设置
11. 提示音与完成反馈
12. 番茄角色与图标资产规范化
13. 响应式与可访问性
14. 计时可靠性与边界处理
15. 测试与验收清单
16. 部署与交付

每个新会话只建议领取一个明确步骤。完成后要说明：

- 修改了哪些文件。
- 实现了哪个模块。
- 如何验证。
- 是否有未完成或需要下个会话接手的事项。

## Technical Stack

当前推荐技术栈：

- HTML5
- CSS3
- Vanilla JavaScript
- Browser native ES Modules
- LocalStorage
- Web Audio API
- Static hosting

暂不引入 React、Vue、构建工具或后端服务，除非用户明确要求升级技术栈。

建议最终结构：

```text
app/
  index.html
  styles.css
  main.js
  state.js
  router.js
  timer.js
  storage.js
  settings.js
  stats.js
  profile.js
  feedback.js
  icons.js
  assets/
```

## Local Preview

当前应用是纯静态页面，可通过本地静态服务器打开。

历史可用地址：

```text
http://127.0.0.1:4173/index.html
```

也可以使用任意静态服务器将 `app/` 作为根目录。

不要依赖 `file://` 作为主要验证方式，因为部分浏览器或编辑器外部打开可能受路径、权限或资源加载限制影响。

## UI Implementation Notes

开发功能时必须保留设计方向：

- 背景：暖白 `#FBFAF6`
- 主色：绿色系
- 休息状态：橙色系
- 主要字体：系统中文字体
- 数字计时：等宽数字
- 卡片：白底、圆角、柔和阴影
- 主按钮：圆形或胶囊形，高优先级按钮使用绿色或休息橙
- 底部导航：固定底部，三项为“计时 / 统计 / 我的”

响应式要求：

- 移动端竖屏优先。
- 桌面端内容居中，最大宽度约 430px 到 480px。
- 触控目标不小于 44px。
- 文字不得溢出卡片。
- 图标必须居中、统一大小和粗细。

## Product Requirements Summary

P0：

- 专注倒计时，默认 25 分钟。
- 休息倒计时，默认 5 分钟。
- 开始 / 暂停 / 继续 / 重置。
- 当前阶段完成提示。

P1：

- 自定义专注时长。
- 自定义休息时长。
- 本地保存设置。
- 恢复默认设置。

P2：

- 阶段完成文案。
- 下一轮专注入口。
- 统计页。
- 我的页偏好设置。

## Coding Rules

- 修改代码前先阅读相关文档和现有实现。
- 优先保持现有视觉，不要随意重构 UI。
- 不要把源码放到根目录。
- 新增业务代码放入 `app/`。
- 新增说明、验收、计划放入 `docs/`。
- 新增问题记录放入 `notes/`。
- 不要删除用户已有文件。
- 不要把下载目录、桌面截图或外部路径作为应用资源依赖。
- 如果需要使用图片，先复制或生成到项目资源目录中，再用相对路径引用。

## Verification Checklist

每次完成开发后至少检查：

- 页面能通过本地静态服务打开。
- 浏览器控制台无明显错误。
- 图片资源无 404。
- 当前修改对应的页面或状态能正常显示。
- 移动宽度下无文字溢出、按钮错位、图标不居中。
- 若涉及计时逻辑，开始、暂停、继续、重置至少手动验证一次。
- 若涉及 LocalStorage，刷新页面后验证数据是否保留。

## Handoff Guidance

如果新会话不知道从哪里开始，请先打开：

```text
docs/development-plan.md
```

然后选择尚未完成的最靠前步骤执行。当前最适合优先启动的是：

```text
第 1 步：项目结构整理与静态基线确认
第 2 步：拆分基础前端文件与设计 Token
```

完成一个步骤后，不要顺手做太多后续功能。保持改动可验证、可回退、可交接。
