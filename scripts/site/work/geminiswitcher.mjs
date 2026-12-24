export default (k) => [
  k.text('One account runs out, the next one takes over', [
    'Antigravity CLI, or <code>agy</code>, is Google’s coding agent for the terminal. It signs into one account at a time, and every account has a limit.',
    'GeminiSwitcher runs <code>agy</code> inside itself. When the limit message appears it quits <code>agy</code>, puts the next account’s token in place and resumes the conversation.',
  ]),
  k.film('hero', 'A terminal session hits a quota error, a panel switches the account, and the conversation resumes', 'The real program in a real terminal. The accounts are made up, <code>agy</code> is played by a stand-in script and the keyring is a fake one.'),
  k.film('palette', 'A command palette with fuzzy search floating over the session', 'Type <code>/</code> on an empty prompt, or press Ctrl+G anywhere. The session underneath comes back cell for cell when the palette closes.'),
  k.demo('Run one account dry', [
    'The limit patterns, the choice of the next account and the guard against burning through all of them are the program’s own. The answers from <code>agy</code> are not.',
    'Send prompts until something gives. Or type your own line and see whether it counts as a limit.',
  ], `<div class="gs">
<div class="gs-term"><div class="gs-log" role="log" aria-live="polite"></div><div class="gs-bar"></div></div>
<form class="gs-in"><input type="text" autocomplete="off" spellcheck="false" aria-label="A line that agy prints" value="Error 429: RESOURCE_EXHAUSTED"><button class="btn" type="submit">agy prints this</button></form>
<div class="gs-b"><button class="btn" type="button" data-a="prompt">Send a prompt</button><button class="btn" type="button" data-a="paste">Paste code with 429 in it</button><button class="btn" type="button" data-a="reset">Start over</button></div>
</div>`),
  k.code({ file: 'src/limits.ts', href: 'https://github.com/yoshik08/agy-switcher/blob/main/src/limits.ts', lang: 'ts', note: ['There is no API to ask whether an account is used up, so the program reads what <code>agy</code> prints.', 'A bare 429 is not enough: it has to sit next to words that make it an error. Whatever you just typed is cut out first, so pasting code that mentions 429 changes nothing.'], src: `
const HARD = [
  { re: /resource_exhausted/i, signal: "RESOURCE_EXHAUSTED" },
  { re: /quota\\s*exceeded/i, signal: "quota exceeded" },
  { re: /\\b429\\b[^.\\n]{0,80}\\b(too many requests|quota|exceeded|limit)\\b/i, signal: "HTTP 429" },
  { re: /error[^.\\n]{0,60}\\b429\\b/i, signal: "HTTP 429" },
];

scan(chunk: string): LimitEvent | null {
  // Remove anything that merely echoes what the user typed, then scan the rest.
  let text = chunk;
  for (const l of [this.pendingInput, ...this.recentInput]) {
    if (l.length >= 3 && text.includes(l)) text = text.split(l).join(" ");
  }
  for (const p of HARD) {
    if (p.re.test(text)) return { kind: "hard", signal: p.signal, at: Date.now() };
  }
}` }),
  k.text('Drawing over someone else’s program', [
    'The status bar has to stay on the last row while <code>agy</code> redraws the screen as it likes. Its requests to change the scrolling area are rewritten so they stop one row short.',
    'A dialog is harder, because a terminal cannot tell you what is under it. So GeminiSwitcher keeps its own copy of the screen in a headless terminal, holds back new output while the dialog is open, then repaints the old cells and releases it.',
  ]),
];
