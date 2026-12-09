# Agent Configuration Guide

你是负责给用户配置 Codex Desktop 中文界面的 Agent。先读根目录 `README.md`，再按本文件执行。不要修改 `ChatGPT.app` / `ChatGPT.exe`，不要要求用户开启代理，不要上传用户的 LocalStorage。

## 目标

在用户的 Codex Desktop 中写入一个 Statsig 本地缓存，使：

- 中文语言层 `72216192` 生效；
- 用户可选择旧 UI 或新 UI；
- Computer Use、浏览器、插件和权限模式尽量保持；
- 不依赖 ChatGPT 登录，不依赖系统代理。

## 执行流程

1. 先读 `README.md`，确认用户是 macOS 还是 Windows。
2. 询问用户选择：
   - `old-ui`（推荐，默认）：旧界面 + 中文 + 全部能力；
   - `new-ui`：新界面 + 中文 + 全部能力。
3. 在项目目录安装依赖：

   ```bash
   npm install
   ```

4. 要求用户完全退出 Codex：
   - macOS：Command+Q，确认 `ChatGPT` 主进程消失；
   - Windows：彻底结束 `ChatGPT.exe` / `Codex.exe`，不能只关窗口。

5. 先检查当前状态（只读）：

   ```bash
   node scripts/inspect.mjs
   ```

   记录 `dbPath`、`stableId`、`selectedSuffix`、`newUiGate`、`permissionModeGate` 和 `i18nLayer`。

6. 注入用户选择的变体：

   ```bash
   node scripts/inject.mjs --variant old-ui
   ```

   如果自动找不到 LocalStorage，先用 `CODEX_LOCAL_STORAGE_DB` 或 `--db` 指定路径。

7. 重新检查：

   ```bash
   node scripts/inspect.mjs
   ```

8. 重新打开 Codex，让用户确认：
   - 中文界面；
   - 旧/新 UI 符合选择；
   - 设置 → 电脑操控可用；
   - 输入框左下角权限选择器不再一直 loading。

## 安全规则

- 不要使用 `sudo`。
- 不要修改应用包、签名或系统代理。
- 不要删除用户 LocalStorage；只允许写 Statsig 相关 key。
- 注入前必须保留自动备份。
- 如果 `isCodexRunning` 报错，停止并让用户彻底退出 Codex。
- 不要把用户 `statsig-export.json`、登录 token、Cookie 或聊天内容提交到仓库。

## 失败处理

- 找不到 leveldb：让用户确认 Codex 已启动过一次，并检查 README 中的路径。
- cache key 不匹配：运行 `node scripts/inspect.mjs`，把 `stableId` 和 `suffixes` 报告给用户；必要时用 `--key-suffix` 指定。
- 界面仍是英文：确认变体包含 `layer_configs.72216192`，确认注入后重启了 Codex；检查 `newUiGate`。
- 只有“完全访问权限”：这可能是旧 UI 组件的限制；检查 `permissionModeGate` 与 `permissionProfile/list`，不要无依据地继续加 gate。
- 缓存 quota 报错：让用户清理旧的同 origin LocalStorage 或恢复备份，再只写入当前变体。

## 不要做

- 不要修改 `webview.asar` 或 `app.asar`，除非用户明确要求并理解更新影响。
- 不要用“开代理启动一次”作为默认方案。
- 不要把这个项目描述成 OpenAI 官方修复。
