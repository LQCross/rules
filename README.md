# 特看精灵 · 逆向与 QX 覆写

微信小程序 `wxd04c95b2d96d8b35` 与 TKJL-9 模块的协议、固件、授权链分析，以及高级功能开关的 QX 覆写。

## 目录

| 路径 | 内容 |
|---|---|
| `固件与接口分析.md` | 云端 API、鉴权、固件下载、BOOT 恢复路径 |
| `高级功能-两个开关.md` | TLSSC/ALC 开关的 BLE 帧格式、结果码、授权三态 |
| `qx/` | Quantumult X 覆写（**生产配置**，真机验证通过） |
| `tools/` | T9EX 帧编解码、QX 覆写自检脚本 |

## QX 覆写

三条 HTTP 校验挡在两个开关前面，覆写掉 `capabilities` 与 `advanced-license` 两个响应即可点开：

```
https://raw.githubusercontent.com/LQCross/rules/main/tkjl-advanced.conf
```

详见 `qx/README.md`。BLE `0xE1` set 帧不在覆写范围内，属设备侧。

## 自检

```powershell
node tools/qx-selftest.js
```

按解包源码里 `advanced-license.js` 的 `u()` 校验规则，逐条核对覆写后的响应能否通过客户端。

## 说明

`unpacked/`、`固件/`、`__APP__.wxapkg` 不入库（见 `.gitignore`），需要时按 `固件与接口分析.md` 的步骤重新解包。
