# Data Notice

本项目不是 OpenAI 官方项目。

`variants/` 中的 Statsig evaluations 快照来自用户自己提供的桌面端缓存，并经过脱敏：

- 不包含登录 token、API Key、Cookie 或聊天内容；
- 已移除 `evaluated_keys`、`derived_fields`、IP/地区/系统/浏览器环境信息；
- 保留 gate、dynamic config、layer 的 ID 和值，用于复现中文界面和功能能力。

该数据仅用于兼容性修复，不代表 OpenAI 官方支持或未来的服务端配置。Statsig gate 可能随版本变化，使用前请自行审查并保留备份。
