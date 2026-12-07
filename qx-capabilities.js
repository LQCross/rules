// Quantumult X · 覆写脚本：GET /api/v1/capabilities
// 只把 data.advanced_license 置 1（客户端要求 ===1，否则「服务器尚未提供可验证的高级功能授权」）。
// 其他字段一律原样透传：cloud-client 用同一份 capabilities 算 supported / 硬件身份，动它会打断连接流程。

function rewrite(body) {
  var obj;
  try { obj = JSON.parse(body); } catch (e) { return body; }
  if (!obj || typeof obj !== 'object' || !obj.data || typeof obj.data !== 'object') return body;
  obj.data.advanced_license = 1;
  return JSON.stringify(obj);
}

if (typeof $done === 'function' && typeof $request !== 'undefined') {
  var out = rewrite($response.body || '');
  $done(typeof out === 'string' && out ? { body: out } : {});
} else if (typeof module !== 'undefined' && module.exports) {
  module.exports = { rewrite: rewrite };
}
