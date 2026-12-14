// Shared helpers for all Netlify Functions.
// Secrets come from Netlify environment variables, never from the page.

const REG_FEE = Number(process.env.REG_FEE || 550);
const CURRENCY = process.env.CURRENCY || 'ZMW';

const OK_STATES = ['successful', 'success', 'completed', 'paid'];

function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

function httpError(message, status) {
  const e = new Error(message);
  e.status = status;
  return e;
}

function requireEnv(names) {
  for (const n of names) {
    const v = process.env[n];
    if (!v || /YOUR_|your_/.test(v)) throw httpError(`Server misconfigured: ${n} is not set.`, 500);
  }
}

/** Zambian numbers as 0XXXXXXXXX. */
function normalizeZmPhone(raw) {
  let p = String(raw || '').replace(/[^\d+]/g, '');
  if (p.startsWith('+260')) p = '0' + p.slice(4);
  else if (p.startsWith('260')) p = '0' + p.slice(3);
  else if (!p.startsWith('0')) p = '0' + p;
  return p;
}

/** Lipila wants 260XXXXXXXXX. */
function lipilaMsisdn(zmPhone) {
  return '260' + zmPhone.slice(1);
}

async function readJson(res) {
  const text = await res.text();
  try { return text ? JSON.parse(text) : {}; } catch { return { raw: text }; }
}

/** Lipila API call. */
async function lipila(method, path, body) {
  requireEnv(['LIPILA_API_KEY', 'LIPILA_BASE_URL']);
  const base = process.env.LIPILA_BASE_URL.replace(/\/$/, '');
  const res = await fetch(base + path, {
    method,
    headers: {
      'x-api-key': process.env.LIPILA_API_KEY,
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await readJson(res);
  if (!res.ok) {
    throw httpError(data.message || data.error || `Lipila request failed (HTTP ${res.status})`, res.status);
  }
  return data;
}

function lipilaStatus(resp) {
  const d = resp.data ?? resp;
  return String(d.status || '').toLowerCase().trim();
}

function lipilaAmount(resp) {
  const d = resp.data ?? resp;
  return Number(d.amount || 0);
}

/** Sends the registration details to Web3Forms, which emails them to the school. */
async function sendToWeb3Forms(fields) {
  const accessKey = process.env.WEB3FORMS_ACCESS_KEY || '8ed81710-19f3-4b1b-89bf-f3c36ab3ff40';
  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      access_key: accessKey,
      subject: 'New LIUTEBM Research Student Registration (PAID K550)',
      from_name: 'LIUTEBM Registration Website',
      ...fields,
    }),
  });
  const data = await readJson(res);
  if (!res.ok || data.success === false) {
    throw httpError('Could not send registration details: ' + (data.message || `HTTP ${res.status}`), 502);
  }
  return data;
}

module.exports = {
  REG_FEE, CURRENCY, OK_STATES,
  json, httpError, requireEnv, normalizeZmPhone, lipilaMsisdn,
  lipila, lipilaStatus, lipilaAmount, sendToWeb3Forms,
};
