import { existsSync } from 'node:fs';
const has = (n) => existsSync(new URL(`../../../assets/work/sportsphere/${n}.webp`, import.meta.url));
export default (k) => [
  has('hero') ? k.film('hero', 'Picking a sport, a program and a time, up to the checkout', 'From the landing page to the checkout. Nothing is paid.') : k.film('venue', 'Badminton venues and a satellite map', 'Every venue of a sport, on a satellite map.'),
  k.text('Court, coach, checkout', [
    'SportSphere is a database course project. You pick a sport, look at its venues from above, choose a program with a day, a time and a price, and pay through Razorpay in test mode.',
    'There is a portal for members, one for gym owners and one for admins. The data lives in MongoDB behind an Express API.',
  ]),
  k.row([
    ['sports', 'A grid of ten sports with program counts', 'Ten sports.'],
    ['programs', 'Badminton programs with venue, day, time and price', 'Each program has a venue, a slot and a price.'],
    ['checkout', 'A checkout window showing a program and the total due', 'The last step before money.'],
  ]),
  k.demo('Believe the signature, not the browser', [
    'After a payment the browser hands the server an order id, a payment id and a signature. The server signs the two ids again with a secret only it holds. The invoice is marked paid only if both signatures match.',
    'Try to cheat.',
  ], `<div class="ss"><div class="ss-b" role="group" aria-label="What the browser sends"><button class="btn" type="button" data-w="ok" aria-pressed="true">Honest payment</button><button class="btn" type="button" data-w="id" aria-pressed="false">Swap the payment id</button><button class="btn" type="button" data-w="guess" aria-pressed="false">Guess a signature</button></div>
<div class="ss-p"><p class="ss-l">The browser sends</p><p class="ss-h">orderId | paymentId</p><p class="ss-v" data-o="msg"></p><p class="ss-h">signature</p><p class="ss-v" data-o="sig"></p></div>
<div class="ss-p"><p class="ss-l">The server computes</p><p class="ss-h">HMAC-SHA256 of the ids, with a demo secret</p><p class="ss-v" data-o="exp"></p><p class="ss-r" data-o="res" role="status"></p></div></div>`),
  k.code({ file: 'node-backend/routes/payments.js', href: 'https://github.com/yoshik08/DBSE-PROJECT/blob/main/node-backend/routes/payments.js', lang: 'js', note: ['The check, and what happens only after it. The amount is read from the stored invoice, never from the request.', 'Before any of this, the route makes sure the invoice belongs to whoever is asking.'], src: `
const expected = crypto
  .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
  .update(orderId + '|' + paymentId)
  .digest('hex');
if (expected !== signature) return res.status(400).json({ error: 'bad signature' });

await Payment.create({
  invoiceId, amountInr: found.invoice.amountInr,
  method: 'razorpay', txnRef: paymentId, status: 'success'
});
found.invoice.status = 'paid';
await found.invoice.save();` }),
  k.text('The invoices that went missing', [
    'An invoice can come from a membership or from a single program booking. The lists for members and admins only followed memberships, so booking invoices and their payers did not show.',
    'The fix joins both paths: a member gets every invoice tied to their subscriptions or their bookings, and the admin table takes the name and program from whichever one exists.',
  ]),
  ...(has('venue') && has('member') ? [k.row([
    ['venue', 'Badminton venues listed beside a satellite map', 'Venues, seen from above.'],
    ['member', 'The All-Access membership card', 'One pass for every program, or a plan for one sport.'],
  ])] : []),
];
