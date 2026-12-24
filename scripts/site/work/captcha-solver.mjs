const chips = ['camago', 'ddqerk', 'jlbffab', 'lufico', 'ssdema', 'tkrali', 'zakosmw', 'zutelf'];
export default (k) => [
  k.text('One picture, one word', [
    'The university login asks you to type the letters in a small picture. This network reads them, so that <a href="/projects/attenly">Attenly</a> can sign a student into their own account and fetch their attendance.',
    'It is a convolutional network followed by two recurrent layers, served as a small Python service and, inside Attenly, run in the app itself.',
  ]),
  k.demo('Try to confuse it', [
    'This is the model from the repository, running in your tab. Pick a picture, then rub parts out or draw over it, with a finger or a mouse. The five small squares are what its layers respond to; the thirty bars are its guess for each column.',
  ], `<div class="cs">
<div class="cs-row">${chips.map((c, i) => `<button class="btn" type="button" data-s="${c}" aria-pressed="${!i}">Picture ${i + 1}</button>`).join('')}</div>
<div class="cs-main"><div class="cs-wrap"><canvas class="cs-pad" width="1200" height="500" tabindex="0" aria-label="The captcha picture. Drag to rub out or draw. With a keyboard, arrows move the brush, space uses it."></canvas><span class="cs-mark" hidden></span></div><div class="cs-out" aria-live="polite"><span class="cs-say">The network loads when you get here, about 2.7 MB</span><span class="cs-word">&nbsp;</span><span class="cs-bar" aria-hidden="true"><i></i></span></div></div>
<div class="cs-row"><button class="btn" type="button" data-tool="erase" aria-pressed="true">Erase</button><button class="btn" type="button" data-tool="draw" aria-pressed="false">Draw</button><button class="btn" type="button" data-act="scratch">Scratch it</button><button class="btn" type="button" data-act="reset">Start over</button></div>
<div class="cs-net" aria-hidden="true">${'<canvas class="cs-stage" width="120" height="50"></canvas>'.repeat(5)}</div>
<ol class="cs-cols" aria-label="The guess for each of thirty columns"></ol>
</div>`),
  k.text('Thirty guesses become one word', [
    'The network never cuts the picture into letters, which would fail here because they overlap. It looks at thirty columns from left to right and names a letter, or nothing, for each.',
    'Then repeats are merged and the nothings are dropped. A blank between two equal letters is what keeps both of them. This is called CTC decoding, and it is a dozen lines.',
  ]),
  k.code({ file: 'app.py', href: 'https://github.com/yoshik08/klu-captcha-solver/blob/main/app.py', lang: 'python', note: ['The whole decoder. <b>seq</b> is the best class for each column; class 0 is the blank.'], src: `
def ctc_greedy_decode(logits: np.ndarray) -> str:
    """logits: [1,T,C] -> decoded string (argmax, collapse repeats, drop blank)."""
    seq = logits[0].argmax(axis=1)  # [T]
    out: list[str] = []
    last = -1
    for c in seq:
        c = int(c)
        if c != last and c != BLANK:
            out.append(ALPHABET[c - 1])
        last = c
    return "".join(out)` }),
  k.text('Getting it into a tab', [
    'The model file is 13.5 MB of 32-bit weights. For this page each weight is cut to one byte and compressed, about 2.7 MB in all, and the layers are written out by hand in JavaScript with one small WebAssembly kernel for the convolutions.',
    'Checked against ONNX Runtime with the original file: the same word on all eight pictures, and on 402 of 408 once copies of them were shifted, erased and scribbled on.',
  ]),
];
