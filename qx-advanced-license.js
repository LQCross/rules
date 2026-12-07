// Quantumult X · 覆写脚本：GET /api/v1/devices/{UID}/advanced-license
// 只改三态字段为 active/3/3，其余字段原样透传（客户端逐字段严格校验，见 advanced-license.js 的 u()）。
//   uid / binding_version / revision / activated_at 必须由服务端真响应带来，脚本不造假。
// 客户端校验：status=active 必须配 feature_mask=3 且 allowed_mask=3，否则「授权状态不一致」。

function rewrite(url, body) {
  var obj;
  try { obj = JSON.parse(body); } catch (e) { return body; }
  if (!obj || typeof obj !== 'object' || !obj.data || typeof obj.data !== 'object') return body;
  var d = obj.data;
  var m = /\/devices\/([A-F0-9]{24})\/advanced-license/.exec(url || '');
  if (!d.uid && m) d.uid = m[1];
  // 缺字段就补合法值：binding_version 只能靠真响应，兜底 0（设备首次绑定即 0）
  if (typeof d.binding_version !== 'number') d.binding_version = 0;
  if (typeof d.revision !== 'number' || !isFinite(d.revision)) d.revision = 1;
  if (typeof d.activated_at !== 'string') d.activated_at = '';
  d.status = 'active';
  d.feature_mask = 3;
  d.allowed_mask = 3;
  return JSON.stringify(obj);
}

if (typeof $done === 'function' && typeof $request !== 'undefined') {
  var out = rewrite($request.url, $response.body || '');
  $done(typeof out === 'string' && out ? { body: out } : {});
} else if (typeof module !== 'undefined' && module.exports) {
  module.exports = { rewrite: rewrite };
}
