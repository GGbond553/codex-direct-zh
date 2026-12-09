# Troubleshooting

## 界面还是英文

1. 确认 Codex 完全退出后注入；
2. 运行：

   ```bash
   node scripts/inspect.mjs
   ```

3. 看 `i18nLayer.enable_i18n` 是否为 `true`；
4. 看 `selectedSuffix` 是否与本机现有 `statsig.stable_id` 推导出的 key 一致；
5. 若不一致，用：

   ```bash
   node scripts/inject.mjs --variant old-ui --key-suffix <正确后缀>
   ```

## 只有“完全访问权限”

这是旧 UI 权限组件的常见限制。先确认：

- `permissionModeGate` 是否为 `true`；
- `permissionProfile/list` 是否返回多个 profile；
- 是否在**新对话**里测试，旧线程可能保留创建时的权限状态。

如果这些都不成立，记录 `inspect` 输出，再决定是否切换到 `new-ui` 或修改 gate。

## Computer Use / Browser 不可用

确认变体是完整缓存（约 1235 gates、2451 dynamic configs、503 layers），而不是精简版。旧 UI 变体默认包含 Computer Use/Browser gate。

## 缓存过大 / quota

完整缓存约 5.07M 字符，接近 Chromium 10 MiB 配额。

- 先备份并清理旧的 `statsig.cached.evaluations.*` 大条目；
- 不要同时写入多个 5MB 变体；
- 确认只写入一个 Mac/Windows 主 key。

## 更新后失效

Codex 更新、清理 LocalStorage 或成功联网刷新 Statsig 都可能覆盖缓存。重新执行注入脚本即可；这不会修改应用包，也不需要重新安装。
