# Agent Playbook

这是一份给配置 Agent 的速查流程。完整规则见根目录 `AGENTS.md`。

## 默认决策

- 用户没有明确选择时：`old-ui`。
- 用户明确要新界面时：`new-ui`。
- 用户只要中文、不想动 UI：`old-ui` 仍然是最安全的默认值，因为它只移除新 UI gate。

## 命令顺序

```bash
npm install
node scripts/inspect.mjs
# 用户彻底退出 Codex
node scripts/inject.mjs --variant old-ui
node scripts/inspect.mjs
# 重新打开 Codex
```

## 判断成功的标准

- `i18nLayer.enable_i18n` 为 `true`
- `newUiGate` 在 old-ui 中为 `null`
- `permissionModeGate` 为 `true`
- `gates` 约 1235（old-ui）/ 1236（new-ui）
- `dynamicConfigs` 为 2451
- `layers` 为 503

如果数字明显不对，说明读到的不是完整缓存，停止并排查路径/备份。
