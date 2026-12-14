// GET /api/payments/status?reference=...
const { json, lipila, lipilaStatus, lipilaAmount } = require('../lib/shared');

exports.handler = async (event) => {
  const reference = String((event.queryStringParameters || {}).reference || '').trim();
  if (!reference) return json(400, { success: false, error: 'Missing reference.' });

  try {
    const resp = await lipila('GET', '/transactions/' + encodeURIComponent(reference));
    return json(200, { success: true, status: lipilaStatus(resp), amount: lipilaAmount(resp) });
  } catch (e) {
    console.error('status error:', e.message);
    return json(e.status && e.status < 600 ? e.status : 500, { success: false, error: e.message });
  }
};
