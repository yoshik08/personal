export default (k) => [
  k.text('A highlight on the likely answer', [
    'MCQ Lens is a browser extension for Chrome and Firefox, made for practice pages. It finds the multiple-choice questions, asks Google AI Mode in your own browser, and draws a box around the suggested option.',
    'It never ticks a box, clicks a button or submits. It is off until you switch it on for a site.',
  ]),
  k.film('change', 'A quiz moves on to its next question and the new answer is highlighted', 'The next question arrives without a new page, and it is read again. These are practice pages made for testing, with the search answered by a stand-in.'),
  k.demo('Read the page yourself', [
    'This runs the extension’s own extraction and answer matching on a small made-up page. Switch how the page is built, read it, then tap a question to see why it was read that way. The replies are written in; nothing is searched.',
  ], `<div class="ml"><div class="ml-b"><button class="btn" type="button" data-m="moodle" aria-pressed="true">Moodle-like</button><button class="btn" type="button" data-m="canvas" aria-pressed="false">Canvas-like</button><button class="btn" type="button" data-m="buttons" aria-pressed="false">Buttons</button><button class="btn" type="button" data-m="plain" aria-pressed="false">Plain text</button><button class="btn ml-go" type="button">Read the page</button><span class="ml-n" role="status"></span></div><div class="ml-g"><div class="ml-s"><div class="ml-p"></div><div class="ml-o" aria-hidden="true"></div></div><div class="ml-w" aria-live="polite"></div></div></div>`),
  k.text('Real quiz pages are messy', [
    'The text nearest a set of radio buttons is often not the question. It can be a hidden "Select one:", a question number or a mark. The extension strips those, and when bare markup has no element to outline, it draws around a text range instead.',
  ]),
  k.code({ file: 'utils/extract.ts', href: 'https://github.com/yoshik08/mcq-lens/blob/main/utils/extract.ts', lang: 'ts', note: ['The boilerplate list, and the function that removes it before anything is treated as a question.'], src: `
/** LMS boilerplate that sits where the question would be (often screen-reader only). */
const GENERIC = [
  /\\b(select|choose|pick|mark|check)\\s+(one or more|all that apply|at least one( answer)?|one|an answer|the (correct|best|right) (answer|option|one))\\s*[:.]?/gi,
  /\\bgroup of answer choices\\b/gi,
  /\\banswer choices\\b/gi,
  /\\bquestion text\\b/gi,
  /\\brequired question\\b/gi,
  /^\\s*(options|answers?|choices)\\s*:?\\s*$/gi,
];

function cleanQuestion(t: string): string {
  let s = t;
  for (const re of GENERIC) s = s.replace(re, ' ');
  return collapse(s).replace(/\\s*\\*+$/, '').trim();
}` }),
  k.film('store', 'MCQ Lens highlighting answers on a Cell Biology practice page', 'The store picture: two single answers, one select-all, and a small panel listing them.'),
];
