export default (k) => [
  k.text('A store check in a browser tab', [
    'Valorant shows four skins a day, and only inside the game. Val showed them on a web page, with the Night Market when it was running, the wallet, and who was on your side during agent select.',
    'You signed in with Google and pasted one Riot cookie, once. The password never touched the site.',
  ]),
  k.film('hero', 'The daily shop with four skins, a countdown and a wallet', 'A still copy of the page, built from the repository\'s own stylesheet. The account and skins are made up.'),
  k.code({ file: 'apps/api/src/persist/crypto.ts', href: 'https://github.com/yoshik08/val/blob/main/apps/api/src/persist/crypto.ts', lang: 'ts', note: ['A stored cookie can sign in as its owner, so it is encrypted before it reaches the database. <b>AES-256-GCM</b>, a fresh random value each time, and a tag that makes decryption fail if the blob was altered.'], src: `
export function enc(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv(ALGO, key(), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  const tag = c.getAuthTag();
  return Buffer.concat([iv, tag, ct]).toString("base64url");
}` }),
  k.text('Then it became SexyVal', 'This was the web-only version. The web store now comes from <a href="/projects/sexyval">SexyVal</a>, which also runs on Windows and Android.'),
];
