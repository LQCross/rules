# Quantumult X 覆写 · 高级功能开关测试

**当前唯一可用配置**：`tkjl-advanced.conf`（分离式）+ 两个 js。已在真机 QX 验证通过。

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

前两条 HTTP 是全部闸门，覆写掉即可点开。BLE 那一层在设备侧，覆写碰不到。

## 文件

| 文件 | 作用 |
|---|---|
| `tkjl-advanced.conf` | `[rewrite_local]` 两条规则 + `[mitm] hostname` |
| `qx-capabilities.js` | `data.advanced_license` 强制 1，其他字段原样透传 |
| `qx-advanced-license.js` | `status/feature_mask/allowed_mask` → `active/3/3`，身份字段透传 |
| `../tools/qx-selftest.js` | 按源码 `u()` 校验规则核对覆写结果 |

授权响应校验极严（`advanced-license.js` 的 `u()`）：`uid` 必须等于当前设备、`binding_version` 必须等于 `provisioning.state().bindingVersion`、`revision` 必须是安全整数、`activated_at` 必须空串或 ISO 8601 带时区、`status` 与 mask 严格配对 `inactive[0,0] / active[3,3] / suspended[3,0]`。所以脚本**只动那三个字段**。

## 部署

上传到 `LQCross/rules/main`（**三个文件必须一起传**）：

```
tkjl-advanced.conf
qx-capabilities.js
qx-advanced-license.js
```

QX 填引用：

```
https://raw.githubusercontent.com/LQCross/rules/main/tkjl-advanced.conf
```

备用：`https://cdn.jsdelivr.net/gh/LQCross/rules@main/tkjl-advanced.conf`

然后开：重写总开关、MITM 总开关、装证书并在 iOS「证书信任设置」信任。

## 坑（都踩过）

**1. 不能把 JS 内联进规则行。** QX 按空格切分规则行，`url script-response-body function rewrite(body) { var obj; ...` 会被判 `invalid Line`，整个引用拒绝加载。规则行只能 `pattern url action 单一参数`，四 token，与 `wkey.conf` 同构。

**2. iCloud 目录放对了 QX 也看不到。** QX 只扫自己容器 `我的 iPhone → Quantumult X`，不是 `iCloud 云盘 → Quantumult X`。Safari 下载默认落在 `下载`，必须手动移动。

**3. 远程引用会随网络失效。** QX 每次执行才去拉脚本，拉不到就静默跳过该条重写。离开局域网/断网时规则形同不存在，所以脚本要放在公网可达的 raw 地址。

## 验证

- QX → 分析 → 网络，筛 `tkjl.710112.top`，两条请求应显示已重写
- 小程序「高级功能」两个开关不再是灰，点开不弹「请先使用激活码激活高级功能」
- 本机自检：`node tools/qx-selftest.js`

## 覆写的边界

QX 只到 HTTP 层，以下仍在设备/固件侧：

- 设备 `capabilities` 掩码（BLE `0xE1` action=0）不含 bit0/bit1 → 界面显示「当前固件不支持」
- `persisted=false` → 只本次上电有效，不进 flash
- `routeValidated=false` → CAN 路由未校验，写了不真正生效
- `reasons=1`「等待 AP 条件」→ 已写入待命，等车辆进 AP 才动作

开关能点、帧能发，车机侧是否动作要另测（`tools/t9ex-codec.js`）。

## 回滚

重写里删掉这条引用，重启小程序即恢复真实授权状态。
