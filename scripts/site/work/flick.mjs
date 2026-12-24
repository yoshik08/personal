const src = 'https://github.com/yoshik08/flick/blob/master/app/src/main/kotlin/dev/flick/';
export default (k) => [
  k.text('One field over everything', [
    'Swipe in diagonally from either bottom corner and a search panel is there, on top of whatever was open. Type two letters, press Go, and it is gone again.',
    'Android lets one app be the default assistant, and the corner swipe belongs to it. Flick takes that slot and puts a search field in it. No voice, no hotword, no feed.',
  ]),
  k.walk([
    ['Swipe', 'The most used apps are already on the first frame, the panel rises on a spring with no overshoot, and the keyboard comes up under it.', 'open', 'The panel of eight apps rising above the keyboard'],
    ['Type', 'Prefixes first, then the starts of words, then initials, then letters in order. Apps opened often rise, and that weight halves every seven days.', 'type', 'Typing into Flick narrows a list of apps'],
    ['Count', 'Type a sum and the answer takes the top row. Go copies it.', 'calc', 'A sum typed into the search field with its answer above it'],
    ['Ask', 'With text in the field, a second card offers the AI apps that are installed. A tap hands them the words. The AI apps in this recording are stand-ins.', 'ask', 'A question in the search field, with a card of AI apps above it and Ask ChatGPT as the highlighted row'],
    ['Gone', 'Pick a row and the app opens on top. The panel does not wait around for it. Recorded on an emulator with the real app.', 'find', 'Typing sett, tapping Settings, and the settings app opening'],
  ], { phone: true }),
  k.demo('Try it', [
    'A drawn phone, with the matching, ranking, calculator and spring ported from the Kotlin. Drag up and inward from a bottom corner, then type. The apps and their history are made up.',
    'Try <b>gm</b>, <b>ca</b>, <b>bank</b>, <b>12*7</b>, or a whole question.',
  ], `<div class="fk">
<div class="fk-phone"><div class="fk-screen">
  <div class="fk-home"><div class="fk-time">9:41</div><p>Drag up and inward from a bottom corner</p><button type="button" class="fk-open">Or open it here</button></div>
  <div class="fk-corner" data-side="l" role="button" tabindex="0" aria-label="Open Flick from the left corner"></div>
  <div class="fk-corner" data-side="r" role="button" tabindex="0" aria-label="Open Flick from the right corner"></div>
  <div class="fk-dim"></div>
  <div class="fk-sheet"><div class="fk-card"></div><div class="fk-ai" hidden></div>
    <label class="fk-field"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#a2a6b3" stroke-width="2.4" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg><input class="fk-in" type="text" placeholder="Search" aria-label="Search apps or type a sum" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="40"></label>
    <div class="fk-keys"></div></div>
  <div class="fk-win"></div><div class="fk-note"></div>
</div></div>
<div class="fk-side">
  <p class="fk-ms" aria-live="off"></p>
  <ol class="fk-why" aria-label="Why the results are in this order"></ol>
  <label class="fk-check"><input type="checkbox" class="fk-pad">Pad the list to 300 apps, as the benchmarks do</label>
  <p>Enter or Go takes the highlighted row, which is always what is shown. Escape, a tap outside or a pull down closes it. Open an app and it weighs more next time.</p>
  <span class="fk-sr fk-live" aria-live="polite"></span>
</div></div>`),
  k.text('The phone kept killing it', [
    'The assistant\'s process is supposed to stay alive. On the phone Flick is built for, a OnePlus Nord 4, a memory guard in the system killed it anyway, every five to fifteen minutes, whenever free memory fell under 2 GB. Battery whitelists did not help. The log showed apps on them being killed too.',
    'So the fight was moved: make coming back cheap. The app list is saved to disk and drawn from there first. A restart used to ask all 93 installed apps for their names again, which meant loading 93 sets of resources, about <b>1,119 ms</b>. Now an app that has not changed keeps its saved name, and the same step takes <b>64 to 125 ms</b>. A swipe that lands on a dead process still opens: first frame 147 ms after the process starts.',
  ]),
  k.code({ file: 'Matcher.kt', href: src + 'Matcher.kt', lang: 'kotlin', note: ['All of the ranking. Each app\'s lowercase name, word starts and initials are worked out once, when the list is built, so a keystroke only compares.', '<b>Tier</b> decides first, then how much the app is used, then the alphabet. The demo above runs a line-for-line port of this.'], src: `
fun tier(q: String, k: MatchKey): Int {
    val n = k.norm
    if (n.startsWith(q)) return PREFIX
    for (i in k.wordStarts) if (i > 0 && n.startsWith(q, i)) return WORD_START
    if (q.length >= 2 && k.initials.startsWith(q)) return INITIALS
    return if (isSubsequence(q, n)) SUBSEQUENCE else NONE
}

private val HIT_ORDER = Comparator<Hit<*>> { a, b ->
    when {
        a.tier != b.tier -> b.tier - a.tier
        a.frecency != b.frecency -> b.frecency.compareTo(a.frecency)
        else -> a.norm.compareTo(b.norm)
    }
}` }),
  k.text('The keyboard moves on your thread', [
    'When the panel opens, the keyboard slides up at the same moment, and Android drives that slide from the thread of the app that asked for it. Any work Flick does there during those frames shows as a stutter in somebody else\'s keyboard.',
    'So the panel is built once and reused, icons are decoded and names measured before anyone swipes, the dimming behind it is a plain background that typing never redraws, and nothing on the way from swipe to launch reads a file or the network.',
  ]),
  k.facts('Measured on the phone', [
    ['20 ms', 'or so from the gesture reaching the app to the first frame, when Flick is running. 20.5 ms median and 26.9 ms at the 95th percentile over 20 swipes, version 1.3.1.'],
    ['2 MB', 'is the whole download.'],
    ['0', 'permissions asked for as installed. It does not have the internet permission at all.'],
    ['1 phone', 'is what it is built and tuned for. It needs Android 16 on arm64; others may work.'],
  ]),
  k.phones([
    ['settings', 'Flick\'s settings screen, with its status card and switches', 'Contacts, files, settings and web search are off until switched on.'],
    ['menu', 'The panel with Ask ChatGPT as the highlighted row', 'When no app matches, Go asks an AI app.'],
    ['light', 'The same panel in light mode', 'It follows the system theme.'],
  ]),
];
