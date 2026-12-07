# Quantumult X 覆写 · 高级功能开关测试

让小程序端 `authorizeEnable()` 放行，从而把「高级功能」两个开关从灰色变成可点。
只改 HTTP 授权响应，不碰云端、不改设备。

## 链路（来自解包 `extension-features.js` / `advanced-license.js`）

```
点开关(开启) → setFeature()
  → char authorizeEnable(mask)
      ① GET /api/v1/capabilities            必须 data.advanced_license === 1
      ② GET /api/v1/devices/{UID}/advanced-license
            status === 'active' 且 (mask & ~allowed_mask) === 0
  → 再过一次 BLE get（config/revision 未变）
  → 发 BLE set 帧 0xE1（QX 管不到这一段）
  → 回读 get，要求 config === 请求值 且 persisted === true
```

两条 HTTP 就是全部闸门，覆写掉它们即可点开。

## 文件

| 文件 | 作用 |
|---|---|
| `advanced-license.conf` | rewrite_local 两条规则 + mitm hostname |
| `qx-capabilities.js` | `data.advanced_license` 强制 1，其他字段原样 |
| `qx-advanced-license.js` | `status/feature_mask/allowed_mask` 改成 active/3/3，其余透传 |
| `../tools/qx-selftest.js` | 用源码里 `u()` 的等价规则校验覆写结果，`node tools/qx-selftest.js` |

授权响应校验很严（`advanced-license.js` 的 `u()`）：
`uid` 必须等于当前设备、`binding_version` 必须等于 `provisioning.state().bindingVersion`、`revision` 必须是非负安全整数、`activated_at` 必须空串或 ISO 8601 带时区、`status` 必须是 `inactive|active|suspended` 且 mask 严格配对 `[0,0] / [3,3] / [3,0]`。
所以脚本**只动那三个字段**，`uid / binding_version / revision` 必须由服务端真响应带来。

## 部署

1. `qx-capabilities.js`、`qx-advanced-license.js` → `iCloud Drive/Quantumult X/Scripts/`
2. `advanced-license.conf` → `iCloud Drive/Quantumult X/Profiles/`，或 App 内「重写 → 引用 → 本机文件」
3. 设置 → 重写 打开；MITM 装证书，再到 iOS「通用 → 关于本机 → 证书信任设置」里打开
4. 微信里删掉小程序再进（`capabilities` 有会话级缓存），打开「高级功能」

## 验证

- QX「分析」里能看到 `/api/v1/capabilities`、`/devices/…/advanced-license` 命中 rewrite
- 小程序里开关不再是灰，点开不弹「请先使用激活码激活高级功能」
- 本机自检：`& 'D:\CODEENV\nodejs\node.exe' 'D:\工作空间\特控精灵\tools\qx-selftest.js'`

## 覆写的边界

QX 只到 HTTP 层，以下仍在设备/固件侧，改不了：

- **设备 capabilities 掩码**（BLE `0xE1` action=0）不含 bit0/bit1 → 界面仍显示「当前固件不支持」
- **`persisted=false`** → 设置只本次上电有效，不进 flash
- **`routeValidated=false`** → CAN 路由未校验，写了不真正生效
- **`reasons=1`「等待 AP 条件」** → 已写入待命，等车辆进 AP 才动作

也就是说：开关能点、帧能发，但车机侧是否真的动作要另测（台架工具 `tools/t9ex-codec.js`）。

## 回滚

设置 → 重写 → 关掉重写（或删掉两条规则），重启小程序即恢复真实授权状态。

## 排查

| 现象 | 原因 |
|---|---|
| 「服务器尚未提供可验证的高级功能授权」 | `/capabilities` 没命中 rewrite，或响应无 `data`（脚本对无 data 的响应原样放行） |
| 「授权响应不完整，请重新查询」 | 真响应少了 `uid/binding_version/revision`，脚本没东西可透传 → 先关重写抓一次真实响应核对 |
| 「授权状态不一致」 | 命中不是 advanced-license 这条（脚本本身固定 active/3/3，正常不会出现） |
| 依旧灰色 | 小程序用了旧缓存，或 MITM 证书未信任 |
