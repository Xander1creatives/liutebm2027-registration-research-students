// POST /api/payments/initiate  { phone, reference, email }
// Sends the K550 mobile money prompt to the customer's phone via Lipila.
const { REG_FEE, CURRENCY, json, normalizeZmPhone, lipilaMsisdn, lipila, lipilaStatus } = require('../lib/shared');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { success: false, error: 'Use POST.' });

  let input = {};
  try { input = JSON.parse(event.body || '{}'); } catch { return json(400, { success: false, error: 'Invalid JSON.' }); }

  const reference = String(input.reference || '').trim();
  const phone = normalizeZmPhone(input.phone || '');

  if (!/^[A-Za-z0-9]{6,40}$/.test(reference)) return json(400, { success: false, error: 'Invalid reference.' });
  if (!/^0\d{9}$/.test(phone)) return json(400, { success: false, error: 'Enter a valid 10-digit mobile money number.' });

  try {
    const resp = await lipila('POST', '/collections/mobile-money', {
      referenceId: reference,
      amount: REG_FEE,
      narration: 'LIUTEBM research registration',
      accountNumber: lipilaMsisdn(phone),
      currency: CURRENCY,
    });
    return json(200, { success: true, reference, status: lipilaStatus(resp) });
  } catch (e) {
    console.error('initiate error:', e.message);
    return json(e.status && e.status < 600 ? e.status : 500, { success: false, error: e.message });
  }
};
