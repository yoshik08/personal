export default (k) => [
  k.text('Find a word in eight long documents', [
    'A Java console app for a data structures course, built as a team. It looks students up by field, and it writes their records out as sentences, one text file per class, then searches those files with Knuth-Morris-Pratt, a string search that never steps back in the text.',
    'The names on this page are invented.',
  ]),
  k.film('hero', 'A terminal where a pattern is typed and the matching lines appear', 'The repo\'s own pattern search, run on a small set of made-up records.'),
  k.demo('The text is read once', [
    'When a letter does not match, a naive search moves the pattern one place and starts over. KMP has already worked out, from the pattern alone, how much of the match is still good.',
    'Type a text and a pattern, then step.',
  ], `<div class="rs"><label>Text<input data-t value="ababcabcabababd" maxlength="40" spellcheck="false"></label><label>Pattern<input data-p value="ababd" maxlength="12" spellcheck="false"></label><div class="rs-v" aria-live="polite"></div><div class="rs-b"><button class="btn" type="button" data-step>Step</button><button class="btn" type="button" data-play>Play</button><button class="btn" type="button" data-reset>Reset</button></div></div>`),
  k.code({ file: 'src/PatternSearch.java', href: 'https://github.com/yoshik08/KLH_CSE_2025-26_S9_TEAM_1_RECORD_SEARCH/blob/main/src/PatternSearch.java', lang: 'java', note: ['The whole search. On a mismatch only <b>j</b>, the place in the pattern, moves back. <b>i</b>, the place in the text, never does.'], src: `while (i < text.length()) {
    if (text.charAt(i) == pattern.charAt(j)) {
        i++;
        j++;
        if (j == pattern.length()) {
            matches.add(i - j);
            j = lps[j - 1];
        }
    } else if (j > 0) {
        j = lps[j - 1];
    } else {
        i++;
    }
}` }),
  k.text('Rows are not documents', [
    'The assignment needed text to search, and the data was a table. One file per student would have meant thousands of tiny files, so the app turns each row into a sentence and groups them by class. The files are rebuilt on every run, so they cannot drift from the table.',
  ]),
];
