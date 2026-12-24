export default (k) => [
  k.text('One file in the middle', [
    'Attenly, an attendance app, has to talk to a college ERP: an old style website with logins, cookies and redirects. This is a small server that can stand between the two. A request goes in, the same request comes out the other side, and the answer comes back.',
    'A proxy that loses one cookie is a login that never works. So cookies, redirects and waiting times are the parts that have to arrive intact.',
  ]),
  k.film('hero', 'A request passes through the proxy step by step while its headers are rewritten', 'One request and its answer. Addresses and cookie values are placeholders.'),
  k.demo('Follow one request', [
    'The same rules as the Python, in the same order. Press next, or use the arrow keys.',
  ], '<div class="ep" tabindex="0" aria-label="A request passing through the proxy, step by step"></div>'),
  k.code({ file: 'app.py', href: 'https://github.com/yoshik08/erp-proxy/blob/main/app.py', lang: 'python', note: ['<b>Redirects are not followed.</b> The app gets the 302 itself, with the address rewritten so the next request comes back through here.', '<b>Set-Cookie is copied by hand.</b> The requests library joins repeated headers with commas, so three cookies arrived as one broken one and the login was lost. The raw headers underneath still have them apart.'], src: `
resp = requests.request(
    method=request.method,
    url=url,
    headers=headers,
    data=request.get_data(),
    cookies=request.cookies,
    allow_redirects=False,
    timeout=TIMEOUT
)
excluded = ('content-encoding', 'content-length', 'transfer-encoding', 'connection', 'set-cookie')
resp_headers = []
proxy_base = request.host_url.rstrip('/')
for k, v in resp.headers.items():
    if k.lower() in excluded:
        continue
    if k.lower() == 'location':
        v = rewrite_location(v, proxy_base)
    resp_headers.append((k, v))
for cookie in resp.raw.headers.getlist('Set-Cookie'):
    resp_headers.append(('Set-Cookie', cookie))` }),
  k.text('When the other side is slow', [
    'The ERP gets 25 seconds. After that the answer is a plain 504 that says so. Any other failure is a 502. The app on the other end always hears something back.',
  ]),
];
