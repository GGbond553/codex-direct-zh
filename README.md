# Codex Direct Zh

> GitHub: <https://github.com/GGbond553/codex-direct-zh>

**让 Codex Desktop 在国内网络直连、API Key / 中转站、第三方模型环境下保持中文界面；可选旧版 UI 或新版 UI，并尽量保留 Computer Use、浏览器、插件和权限模式等能力。**

> 非 OpenAI 官方项目。只写入 Codex 的用户数据（Statsig Local Storage），不修改 `ChatGPT.app` / `ChatGPT.exe`，不注入代理，不要求 ChatGPT 登录。

## 这个项目为谁准备

这个项目主要面向以下用户：

- **中转站用户**：Codex 的 `openai_base_url` 指向第三方 OpenAI-compatible API，不依赖官方 ChatGPT 登录。
- **Codex 接入其他模型的用户**：通过 OpenCode、OpenRouter、自建网关或其他兼容端点使用 Codex。
- **国内网络环境直连 Codex 的用户**：不常开代理，启动时无法稳定访问 Statsig / OpenAI 配置服务。
- **不想被新 UI 打扰的用户**：希望中文界面和旧版布局，同时保留电脑操控、浏览器、插件等功能。
- **希望 Agent 直接代配置的用户**：项目根目录的 [`AGENTS.md`](./AGENTS.md) 给出了完整执行流程，Agent 读完即可按步骤配置。

## 它解决什么问题

Codex Desktop 的语言包本来就在本地，但 Webview 是否加载语言包受 Statsig 的动态开关控制，核心是：

```text
layer 72216192 -> enable_i18n
```

在 API Key / 中转站 / 国内直连场景下，Statsig 经常拿不到值，默认回退英文。即使 `config.toml` 里已经写了：

```toml
[desktop]
localeOverride = "zh-CN"
```

也因为 `enable_i18n` 的默认值是 `false` 而不生效。

完整缓存能让界面恢复中文，但也会把新 UI 和其他实验开关一起打开。本项目的做法是：

- 保留完整的 Statsig evaluations 快照；
- 只移除控制新 UI 的 gate `3085093835`；
- 保留语言 layer `72216192`；
- 另外把权限模式可见 gate `4226282475` 设为 true，让旧 UI 尽量能显示权限选择器。

## 两种变体

| 变体 | 文件 | 效果 |
|---|---|---|
| 旧 UI（默认） | `variants/old-ui.json` | 中文 + 旧界面 + 全部功能；移除新 UI gate `3085093835` |
| 新 UI | `variants/new-ui.json` | 中文 + 新界面 + 全部功能；保留新 UI gate |

两个变体都保留：

- 1,235 / 1,236 个 feature gate
- 2,451 个 dynamic config
- 503 个 layer
- Computer Use / 浏览器 / 插件相关能力
- 中文语言层

旧 UI 变体额外把 `4226282475`（权限模式可见）设为 true。

## 快速开始

### 前置条件

- Codex Desktop（macOS 或 Windows）
- Node.js 20+
- **先完全退出 Codex**（macOS：Command+Q；Windows：彻底结束 ChatGPT / Codex 进程）

### macOS / Linux

```bash
cd codex-direct-zh
npm install
node scripts/inject.mjs --variant old-ui
open -a ChatGPT
```

### Windows PowerShell

```powershell
cd codex-direct-zh
npm install
node .\scripts\inject.mjs --variant old-ui
Start-Process "ChatGPT"
```

默认是**旧 UI + 中文 + 全部能力**。

想切回新 UI：

```bash
node scripts/inject.mjs --variant new-ui
```

## Agent 直接配置

让 Agent 读根目录的 [`AGENTS.md`](./AGENTS.md)。Agent 应该：

1. 询问用户要旧 UI 还是新 UI（默认旧 UI）；
2. 自动定位 Codex Local Storage；
3. 检查 Codex 是否完全退出；
4. 自动备份 leveldb；
5. 运行 `node scripts/inject.mjs --variant <old-ui|new-ui>`；
6. 运行 `node scripts/inspect.mjs` 验证；
7. 重新打开 Codex 并让用户检查中文、布局和 Computer Use。

Agent 不需要改 `ChatGPT.app`，不需要开启代理，也不需要清除用户数据。

## 手动指定路径

如果自动找不到 Codex 的 Local Storage，可以手动传路径：

```bash
node scripts/inject.mjs \
  --variant old-ui \
  --db "$HOME/Library/Application Support/Codex/Default/Local Storage/leveldb"
```

Windows 的 Microsoft Store 包通常在：

```text
%LOCALAPPDATA%\Packages\OpenAI.Codex_2p2nqsd0c76g0\LocalCache\Roaming\Codex\web\Codex\Default\Local Storage\leveldb
```

也支持环境变量：

```bash
export CODEX_LOCAL_STORAGE_DB="/path/to/leveldb"
```

## 验证

```bash
node scripts/inspect.mjs
```

应能看到：

```text
selectedSuffix: 191084384
gates: 1235
dynamicConfigs: 2451
layers: 503
newUiGate: null        # old-ui
permissionModeGate: true
i18nLayer: { locale_source: "IDE", enable_i18n: true }
```

Windows 上的 suffix 不一定是 `191084384`；脚本会根据本机的 `statsig.stable_id` 自动计算。

## 备份与恢复

注入脚本会自动备份：

```text
<leveldb>.bak-codex-direct-zh-YYYYMMDDHHMMSS
```

恢复旧缓存：

1. 完全退出 Codex；
2. 删除/移走当前 `leveldb`；
3. 把备份目录复制回原路径；
4. 重新打开 Codex。

也可以直接注入另一个变体覆盖当前缓存。

## 隐私与脱敏

`variants/` 中的 JSON 已移除：

- `evaluated_keys`
- `derived_fields`
- IP、国家、操作系统、浏览器版本等环境指纹
- `full_checksum`、`company_lcut`、`target_app_used`
- session recording 相关字段

保留了 Statsig 的 gate/config/layer ID 和值。它们不包含登录 token、API Key、Cookie 或聊天内容。

运行脱敏检查：

```bash
npm run privacy
```

## 注意事项

- **这是用户数据层兼容补丁，不是官方修复。**
- Codex 更新、清理 LocalStorage、联网刷新 Statsig 后，缓存可能被覆盖或清空；重新运行注入脚本即可。
- 缓存接近 Chromium localStorage 10 MiB 配额（约 96.7%）；如果同 origin 还有其他大缓存，可能触发 quota 错误。
- 旧 UI 的权限选择器受旧 UI 组件限制；如果升级后行为变化，使用 `node scripts/inspect.mjs` 检查 gate 和语言层。
- 如果公司/组织策略不允许修改客户端本地数据，请不要使用。

## 目录结构

```text
codex-direct-zh/
├── AGENTS.md
├── README.md
├── package.json
├── variants/
│   ├── old-ui.json
│   ├── new-ui.json
│   ├── metadata.json
│   └── README.md
├── scripts/
│   ├── core.mjs
│   ├── inject.mjs
│   ├── inspect.mjs
│   └── check-privacy.mjs
└── docs/
    ├── agent-playbook.md
    └── troubleshooting.md
```

## 参考

- Codex Desktop 语言问题：GitHub Issue [openai/codex#52471](https://github.com/openai/codex/issues/52471)、[#65050](https://github.com/openai/codex/issues/65050)、[#24741](https://github.com/openai/codex/issues/24741)
- Statsig 缓存配额问题：Issue [#65026](https://github.com/openai/codex/issues/65026)

## License

脚本代码使用 MIT License。`variants/` 中的 Statsig 快照仅作为兼容性数据提供，不代表 OpenAI 官方立场，不提供任何担保。
