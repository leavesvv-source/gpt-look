# 架构分析与实现说明

## xiaoke-look 的参考架构

[bananaeat/xiaoke-look](https://github.com/bananaeat/xiaoke-look) 通过 Claude Code 桌面端的插件引擎加载 `hooks/register.tsx`，注册 `/xiaoke` 命令并通过 `$.theme.set()` 注入背景 SVG、配色与毛玻璃遮罩，由 `$.clock.every()` 每 10 分钟检查自动时段。

## Codex 桌面端调研结论

macOS 本机 `ChatGPT.app`（`com.openai.codex`）基于 Electron 渲染 `app://-/index.html`。应用资源内置 Codex CLI、MCP 与技能扩展机制，但暂未提供类似 Claude Code 的桌面背景或 `theme.set` 插件接口。

检查页面 CSS 与运行时 DOM 后确认：
- Codex 桌面端使用统一的 CSS 自定义属性体系（如 `--app-color-background-surface-under`、`--color-token-side-bar-background`、`--color-surface`、`--color-background-composer-surface`、`--color-background-user-message`、`--codex-base-accent` 等）。
- 工作区画布由 `div.rounded-s-xl-base.bg-surface` 与 `<main>` 承载，`<main>` 内部对话容器默认透明，因此无需改写应用包即可在运行时安全注入独立背景舞台层。

## gpt-look 的实现方案

1. **可逆 CDP 运行时注入**：通过仅监听 `127.0.0.1` 的 Chromium DevTools Protocol 注入样式与 DOM，不改写 `app.asar` 或应用签名，不触碰账号认证与对话逻辑。
2. **无白边抠图 + WebP 内联**：对 6 张 1024×1536 原画做外围纸色精确抠图并导出轻量 RGBA WebP（全部 6 张合计约 1 MB），直接随注入脚本以 `data:` URI 内联，零外部网络请求且支持应用内 0 延迟切换。
3. **动态人脸留白与阅读遮罩**：根据实时画布高度与每张立绘的面部坐标计算安全区，使用柔和多段渐变遮罩保证正文易读且不遮挡人物面部，并避开右上角悬浮卡片。
4. **内联 SVG 氛围粒子**：为 6 套主题分别生成纯 CSS 驱动的矢量粒子层（花瓣、光尘、星光、流星、雨丝、涟漪、红叶、咖啡热气等），遵循 `prefers-reduced-motion`。
5. **应用内控制面板**：在右下角提供低干扰悬浮胶囊与 `⌘⇧G` 快捷键，支持切换主题、遮罩、靠左/靠右、自动时段、轮播演示与一键恢复原版。
