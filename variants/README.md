# Variants

## `old-ui.json`

- 默认变体
- 中文 + 旧 UI
- 移除新 UI gate `3085093835`
- 权限模式 gate `4226282475` 设为 `true`
- 保留完整功能数据：1,235 gates / 2,451 dynamic configs / 503 layers

## `new-ui.json`

- 中文 + 新 UI
- 保留新 UI gate `3085093835`
- 权限模式 gate `4226282475` 设为 `true`
- 保留完整功能数据：1,236 gates / 2,451 dynamic configs / 503 layers

两个变体都不包含用户身份、IP、token 或聊天记录。具体计数和 SHA-256 见 `metadata.json`。
