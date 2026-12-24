export default (k) => [
  k.text('A CSV goes in, a forest comes out', [
    'Engagement Predictor takes a table of social media posts and guesses whether each one did low, medium or high. A university course project, made in a team.',
    'It cleans the file, trains a decision tree and a random forest (many trees that vote), draws how they did, and lets you move sliders for a post that does not exist yet. All of it in the tab.',
  ]),
  k.film('hero', 'The sample data is loaded, the models train and the charts appear', 'The real page, on the sample file that ships with it.'),
  k.demo('Click some points, grow a forest', [
    'The same tree code as the app, on two numbers instead of a table. Each tree sees its own random draw of your points. The colour behind them is the vote.',
    'Pick a colour and click the plane.',
  ], `<div class="eg"><canvas class="eg-c" width="1200" height="760" tabindex="0" aria-label="A plane of coloured points and the regions the forest has learned. Arrow keys move the marker, Enter adds a point."></canvas><div class="eg-b"><button class="btn eg-k" type="button" data-k="0" aria-pressed="true">Low</button><button class="btn eg-k" type="button" data-k="1" aria-pressed="false">Medium</button><button class="btn eg-k" type="button" data-k="2" aria-pressed="false">High</button><button class="btn" type="button" data-a="grow">Grow again</button><button class="btn" type="button" data-a="one">One tree</button><button class="btn" type="button" data-a="clear">Clear</button></div><p class="eg-s" aria-live="polite"></p></div>`),
  k.code({ file: 'script.js', href: 'https://github.com/yoshik08/Team21-Engagement-Classification', lang: 'js', note: ['The split search. For each of a few random features, sort the rows, walk the sorted list once and move one row at a time from the right side to the left. <b>Gini</b> measures how mixed a side still is; the cut that lowers it most wins.'], src: `
for (i = 0; i < sorted.length - 1; i++) {
  var si = sorted[i];
  leftC[y[si]]++; rightC[y[si]]--; leftN++;
  var rightN = total - leftN;
  if (leftN < opts.minLeaf || rightN < opts.minLeaf) continue;
  if (X[sorted[i]][f] === X[sorted[i + 1]][f]) continue;
  var gain = parentGini
    - (leftN / total) * giniCounts(leftC, leftN)
    - (rightN / total) * giniCounts(rightC, rightN);
  if (gain > bestGain) {
    bestGain = gain; bestF = f;
    bestT = (X[sorted[i]][f] + X[sorted[i + 1]][f]) / 2;
  }
}` }),
  k.text('The upload does not leave', [
    'There is no server to train on, so the trees are written in plain JavaScript: splitting, bootstrap samples, voting, the confusion tables and the feature ranking. The trained trees use the same flat arrays as the model that ships with the page, so one predict function serves both.',
    'Files are never clean. Missing numbers get the median, duplicate rows are dropped and outliers are capped before anything learns from them.',
  ]),
  k.facts('The shipped model', [
    ['1,500', 'rows after 25 duplicates are removed, split evenly over the three levels.'],
    ['72%', 'right on 300 held-out rows with the forest. Guessing would get 33%.'],
    ['69%', 'for the single decision tree. Medium is the hard one for both.'],
  ]),
];
