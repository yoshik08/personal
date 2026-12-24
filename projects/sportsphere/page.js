// The server's check from routes/payments.js, with a demo secret: HMAC-SHA256(orderId|paymentId) against the signature sent in.
const root = document.querySelector('.ss'), out = (n) => root.querySelector(`[data-o="${n}"]`);
const SECRET = 'demo_secret_not_a_real_key', ORDER = 'order_demo_7Qk2', PAID = 'pay_demo_A91x';
const enc = new TextEncoder();
async function hmac(text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
let turn = 0;
async function send(way) {
  const me = ++turn;
  const payment = way === 'id' ? 'pay_demo_B02z' : PAID;
  const signature = way === 'guess' ? [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('') : await hmac(ORDER + '|' + PAID);
  const expected = await hmac(ORDER + '|' + payment);
  if (me !== turn) return;
  out('msg').textContent = ORDER + '|' + payment;
  out('sig').textContent = signature;
  out('exp').innerHTML = [...expected].map((c, i) => (c === signature[i] ? c : `<b>${c}</b>`)).join('');
  const ok = expected === signature;
  out('res').textContent = ok ? 'Match. Invoice paid, booking confirmed.' : '400 bad signature. Invoice still pending.';
  out('res').classList.toggle('no', !ok);
  root.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === way));
}
root.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => send(b.dataset.w)));
send('ok');
