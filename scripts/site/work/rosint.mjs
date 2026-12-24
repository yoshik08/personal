const GH = 'https://github.com/yoshik08/ROSINT-Extension';
export default (k) => [
  k.text('The profile is empty. The history is not', [
    'Reddit lets an account hide its posts and comments from its profile page. What was already written is often still in public archives.',
    'Rosint is a browser extension that asks those archives and puts the history back where Reddit would have shown it, in rows drawn like Reddit’s own. Accounts in these pictures are invented.',
  ]),
  k.wipe(['hidden', 'A Reddit profile that says it keeps its posts hidden'], ['restored', 'The same profile with a header saying 10 posts and 12 comments restored, and the rows below it'], 'Drag. Left is what Reddit draws. Right is the same page with the extension.'),
  k.demo('Two archives, one history', [
    'Arctic Shift and PullPush overlap, disagree and go down. The rows are merged by id, sorted, and then checked: signed in, Reddit is asked about every one of them and whatever was deleted or removed is dropped.',
    'Turn things off. The rules are the ones in the extension; the rows are made up.',
  ], `<div class="rs">
<div class="rs-bar" role="group" aria-label="Change the conditions">
<button type="button" data-k="arctic" aria-pressed="true">Arctic Shift up</button><button type="button" data-k="pull" aria-pressed="true">PullPush up</button><button type="button" data-k="slow" aria-pressed="false">PullPush slow</button><button type="button" data-k="signed" aria-pressed="true">Signed in to Reddit</button><button type="button" data-k="asked" aria-pressed="false">Account asked to be removed</button><button type="button" data-k="listdown" aria-pressed="false">Removal list down</button>
</div>
<div class="rs-panel rs-gate"><span class="rs-hash"></span><span class="rs-check" role="status"></span></div>
<div class="rs-grid">
<div class="rs-src"><div class="rs-panel rs-col" data-col="a"><h3>Arctic Shift <small></small></h3><ul></ul></div><div class="rs-panel rs-col" data-col="p"><h3>PullPush <small></small></h3><ul></ul></div></div>
<div class="rs-panel rs-out"><div class="rs-banner" aria-live="polite"><div><p class="rs-title"></p><p class="rs-note"></p></div></div>
<div class="rs-tools"><div role="group" aria-label="Order"><button type="button" data-s="new" aria-pressed="true">New</button><button type="button" data-s="hot" aria-pressed="false">Hot</button><button type="button" data-s="top" aria-pressed="false">Top</button></div><span class="rs-sum"></span></div>
<ul class="rs-rows"></ul></div>
</div></div>`),
  k.walk([
    ['Where it says nothing', 'The extension only acts when a profile hides its history. While it asks the archives, the space holds placeholders in the shape of the rows to come.', 'cover', 'The hidden notice gives way to placeholders and then to restored posts and comments'],
    ['Saved for next time', 'A profile that was opened before paints at once from a copy kept in the browser, and stays readable when both archives are down.', 'offline', 'Restored rows under a header that says they were saved in the browser'],
    ['Signed out', 'Reddit then refuses the live check, so rows are shown as archived copies, and the header says so.', 'signedout', 'Restored rows under a header that says scores and text are as they were saved'],
  ]),
  k.film('hero', 'A visible pointer scrolls a restored profile, sorts it by top and switches to the posts tab', 'Reddit’s own tabs and sort menu keep working: the restored rows follow them.'),
  k.text('Reddit keeps moving the floor', [
    'Reddit is a single page application. It swaps the page under the extension, mounts the feed late, and draws the hidden notice in the viewer’s language. Each profile and tab gets its own run with its own abort switch, so leaving cannot leave stale rows behind, and a run that started before the feed existed tries again when it appears.',
    'The awkward one was speed. PullPush fails slowly, and waiting for it held every page for about twenty seconds. Now it gets two seconds once Arctic Shift has answered, one attempt, and five minutes of silence after a failure.',
  ]),
  k.code({ file: 'src/blocklistClient.js', href: `${GH}/blob/main/src/blocklistClient.js`, lang: 'js', note: ['Anyone can ask to be left out. The list holds <b>hashes</b>, so the names appear nowhere in the code or the download.', 'The last line is the policy: if the list cannot be read, for any reason, the account is treated as removed and no archive is asked.'], src: `
return async hash => {
    try {
        configPromise ||= read('/api/config').then(config => {
            /* ... */
        });
        if (!(await configPromise).featuresEnabled) return false;
        if (!blocklistPromise || now() >= blocklistExpires) {
            /* concurrent checks share one request; failures are never reused */
        }
        return (await blocklistPromise).has(hash);
    } catch { return true; } // Refuse archive requests while restrictions cannot be checked.
};` }),
  k.row([
    ['popup-ready', 'The popup: history restored, with posts, comments and the state of each service', 'What is on the page, and which services answered.'],
    ['popup-loading', 'The popup while the archives are being searched', 'Searching.'],
    ['popup-offline', 'The popup showing a saved copy with both archives failing', 'Both archives down, saved copy on screen.'],
  ], { tall: true }),
  k.wipe(['quiet-off', 'A signed out Reddit page covered in sign-in prompts and blurred pictures'], ['quiet-on', 'The same page with the prompts gone and the pictures shown'], 'Drag. Quiet Reddit: signed out, the sign-in pop-up, the app banners and the age gate are taken away. One switch turns it off.'),
  k.text('What it will not do', [
    'No account, no analytics, no tracking. The only sites it talks to are Reddit, the two archives and the removal list.',
    'It is not affiliated with Reddit, Arctic Shift or PullPush, and it is not in the browser stores yet: it installs from the release files or from source.',
  ]),
];
