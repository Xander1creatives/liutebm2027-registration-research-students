// POST JSON: registration fields + payment_reference
// 1. Confirms the K550 payment with Lipila.
// 2. Only then sends the registration details to Web3Forms.
const {
  REG_FEE, OK_STATES, json, normalizeZmPhone, lipila, lipilaStatus, lipilaAmount, sendToWeb3Forms,
} = require('../lib/shared');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { success: false, error: 'Use POST.' });

  let f = {};
  try { f = JSON.parse(event.body || '{}'); } catch { return json(400, { success: false, error: 'Invalid JSON.' }); }

  const ref = String(f.payment_reference || '').trim();
  if (!ref) return json(400, { success: false, error: 'Missing payment reference.' });

  const required = ['full_name', 'student_number', 'year_of_study', 'program', 'study_time', 'phone', 'email', 'address'];
  for (const k of required) {
    if (!String(f[k] || '').trim()) return json(400, { success: false, error: `Missing field: ${k}` });
  }
  if (!['Full Time', 'Distance'].includes(f.study_time)) return json(400, { success: false, error: 'Invalid study time.' });
  if (!/^\S+@\S+\.\S+$/.test(f.email)) return json(400, { success: false, error: 'Invalid email.' });
  const phone = normalizeZmPhone(f.phone);
  if (!/^0\d{9}$/.test(phone)) return json(400, { success: false, error: 'Invalid phone number.' });

  try {
    // 1. Confirm payment with Lipila on the server. Never trust the browser.
    const check = await lipila('GET', '/transactions/' + encodeURIComponent(ref));
    if (!OK_STATES.includes(lipilaStatus(check))) return json(402, { success: false, error: 'Payment not confirmed yet.' });
    if (Math.abs(lipilaAmount(check) - REG_FEE) > 0.01) return json(402, { success: false, error: 'Payment amount mismatch.' });

    // 2. Send the registration details to Web3Forms (emailed to the school).
    await sendToWeb3Forms({
      name: f.full_name.trim(),
      student_number: f.student_number.trim(),
      year_of_study: f.year_of_study.trim(),
      program_of_study: f.program.trim(),
      study_time: f.study_time,
      phone,
      email: f.email.trim(),
      address: f.address.trim(),
      amount_paid: `K${REG_FEE}`,
      payment_reference: ref,
    });

    return json(200, { success: true, reference: ref });
  } catch (e) {
    console.error('registration error:', e.message);
    return json(e.status && e.status < 600 ? e.status : 500, { success: false, error: e.message });
  }
};
