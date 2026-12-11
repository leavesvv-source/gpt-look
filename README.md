# gpt-look · GPT 娘 Codex 桌面端主题 Mod

给 Codex 桌面端（macOS `ChatGPT.app` / `com.openai.codex`）做的「GPT 娘」外观 Mod，灵感与体验参考 [bananaeat/xiaoke-look](https://github.com/bananaeat/xiaoke-look)。

六套独立场景、配色、无白边立绘与 SVG 飘落粒子（花瓣、星光、流星、雨丝、涟漪、红叶、咖啡热气），内置应用内悬浮切换面板（`⌘⇧G`）、随时间自动切换和 6 套轮播演示。**完全不修改 `ChatGPT.app` 应用包或代码签名**，退出重启即可恢复原版。

A reversible GPT-chan illustrated theme mod for the Codex desktop app on macOS (`ChatGPT.app` / `com.openai.codex`), inspired by [bananaeat/xiaoke-look](https://github.com/bananaeat/xiaoke-look). Six illustrated looks with custom palettes, animated SVG ambient particles, an in-app quick switcher (`⌘⇧G`), time-of-day auto-switching, and zero modifications to the signed app bundle.

![gpt-look 6 themes showcase](docs/showcase.png)

## 主题一览 / Looks

| ID | 主题 | 模式 | 默认位置 | 动画粒子 | 预览 |
| --- | --- | --- | --- | --- | --- |
| `morning` | 清晨·睡衣早餐 | 浅色 | 右 | 晨光微尘、微风绿叶、热茶蒸汽、飞鸟 | ![](docs/preview_morning.png) |
| `afternoon` | 午后·窗边读书 | 浅色 | 右 | 淡紫花瓣、花朵、光尘、星芒 | ![](docs/preview_afternoon.png) |
| `cafe` | 咖啡店·女仆茶点 | 浅色 | 左 | 咖啡热气、咖啡豆、爱心、暖光尘 | ![](docs/preview_cafe.png) |
| `rain` | 雨天·窗边热茶 | 浅色 | 右 | 斜落雨丝、地面水纹涟漪、水雾微粒 | ![](docs/preview_rain.png) |
| `dusk` | 黄昏·放学制服 | 浅色 | 左 | 飘落红叶、归巢飞鸟、初升星光 | ![](docs/preview_dusk.png) |
| `night` | 夜读·台灯星夜 | 深色 | 右 | 闪烁繁星、划过流星、台灯暖光尘 | ![](docs/preview_night.png) |

## 快速开始 / Quick Start

要求 macOS、已安装 `ChatGPT.app`（Codex 桌面端）以及 Node.js 20+。

```sh
git clone https://github.com/leavesvv-source/gpt-look.git
cd gpt-look
```

首次使用前先彻底退出当前运行的 Codex（`⌘Q`），然后一键启动并注入：

```sh
./scripts/launch-codex.sh
# 或
node src/cli.mjs start
```

### 应用内直接切换（免终端）

注入成功后，在 **Codex 右下角点击 `✦` 胶囊** 或按下 **`⌘⇧G`** 即可呼出控制面板：
- 缩略图秒切全部 6 套主题（内置轻量化 WebP 资源，切换 0 延迟）
- 实时拖动调节对话栏磨砂玻璃遮罩（0%–92%，内置「全透明 0% / 标准 56% / 专注 80%」快捷档位）
- `faceShift` 自动把人物面部摆进对话栏侧边空隙，不压正文、不糊脸
- 一键切换立绘位置（默认 / 靠左 / 靠右）
- 开启随本地时间自动换（每 10 分钟检查时段）
- 一键启动 6 套主题轮播演示（Demo）
- 暂停粒子动画（同时遵循系统「减少动态效果」）或一键恢复 Codex 原版外观

### 命令行用法 / CLI

支持英文 ID 与中文别名（`清晨`、`午后`、`女仆`、`雨天`、`制服`、`夜读`）：

```sh
node src/cli.mjs list --aliases              # 列出全部主题与别名
node src/cli.mjs apply 夜读                  # 切换为深色夜读主题
node src/cli.mjs apply auto                  # 随本地时间自动切换
node src/cli.mjs demo 6                      # 每 6 秒轮播一遍全部 6 套主题
node src/cli.mjs config --veil 30            # 调整消息遮罩透明度（0 为全透明）
node src/cli.mjs config --side right         # 固定立绘靠右（auto / left / right）
node src/cli.mjs config --tz +8              # 设置自动模式时区（auto 改回跟随系统）
node src/cli.mjs config --reduced-motion     # 关闭粒子动画（--motion 恢复）
node src/cli.mjs status                      # 查看当前配置与连接状态
node src/cli.mjs preview --open              # 在浏览器打开离线预览（无需连接 Codex）
node src/cli.mjs reset                       # 一键恢复 Codex 原始外观
```

### 开机自启与无黑框启动器（零常驻进程） / Autostart & Launcher App

支持一键生成带 Codex 图标的轻量 macOS 启动器 `~/Applications/Codex GPT Look.app` 与一次性 `LaunchAgent`（登录后拉起带主题的 Codex 并立即退出，**0 后台常驻进程**）：

```sh
./scripts/setup-autostart.sh     # 安装启动器 App（可拖到 Dock）并启用开机自启
~/.gpt-look/scripts/remove-autostart.sh   # 一键取消开机自启并移走启动器
```

> 提示：如果系统设置或 ChatGPT 自带的「登录时打开」也处于开启状态，建议关闭原版自带的开机自启，仅保留 `gpt-look` 的开机自启，避免抢先以无调试端口模式启动。

### 安装到用户目录 / Install & Uninstall

```sh
./scripts/install.sh
~/.gpt-look/scripts/launch-codex.sh
# 或在 Finder 中双击 ~/.gpt-look/scripts/start-gpt-look.command

# 卸载（仅移入废纸篓，不改动 ChatGPT.app）
~/.gpt-look/scripts/uninstall.sh
```

## 原理与安全说明 / How It Works

- **不改应用包**：Codex 桌面端目前不提供类似 Claude Code 的插件主题 API，因此本项目通过仅绑定本机回环地址（`127.0.0.1:9229`）的 Chromium DevTools Protocol 在运行时注入样式与 DOM，不改写 `app.asar`、不破坏签名、不触碰账号认证或对话数据。
- **完全离线资源**：所有立绘和 SVG 粒子均以本地 `data:` URI / 内联 SVG 注入，不发任何外部网络请求。
- **可逆恢复**：点击面板「恢复原版」、运行 `node src/cli.mjs reset`，或正常退出后直接打开 Codex 均可完全还原。

## 致谢与许可 / Credits & License

- 灵感、自动时段切换、透明遮罩与 SVG 氛围粒子设计参考 [bananaeat/xiaoke-look](https://github.com/bananaeat/xiaoke-look)。
- 代码采用 [MIT License](LICENSE) 开源；`assets/` 与 `docs/` 中的 GPT 娘插画请仅作非商业用途。本项目为爱好者自制外观 Mod，与 OpenAI 无关。
