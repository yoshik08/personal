export default (k) => [
  k.film('hero', 'The asset manager dashboard, scrolled', 'The live demo. Its data is seeded and resets on its own.'),
  k.demo('Drag a point, move the line', 'Each dot is a service: days since the one before, and days until the one after. The line is ridge regression solved in one step, on one input where the app uses six. Lambda is how hard it holds the slope down; the app uses 10. The dots here are made up.', `<div class="am"><canvas class="am-c" width="960" height="540" tabindex="0" role="application" aria-label="Scatter plot. Drag a point, or pick one with [ and ] and move it with the arrow keys."></canvas><label class="am-l">lambda <output>10</output><input type="range" min="0" max="100" value="10" step="1"></label><p class="am-o" aria-live="polite"></p><button class="btn am-r" type="button">Reset points</button></div>`),
  k.code({ file: 'predictor.py', href: 'https://github.com/yoshik08/corporate-asset-management/blob/main/predictor.py', lang: 'python', note: 'The whole model. Features are scaled to the same spread, a column of ones is added for the intercept, and the penalty skips that column.', src: `
mean, std = X.mean(axis=0), X.std(axis=0)
std[std == 0] = 1.0
Xs = (X - mean) / std
# Ridge: add intercept column, penalise everything except the intercept.
Xd = np.hstack([np.ones((len(Xs), 1)), Xs])
p = Xd.shape[1]
penalty = np.eye(p) * LAMBDA
penalty[0, 0] = 0.0
coef = np.linalg.solve(Xd.T @ Xd + penalty, Xd.T @ y)` }),
  k.text('Too little history', [
    'A new database has almost nothing to learn from. Below 8 pairs of services the model is not trained, and each category gets a fixed interval: 60 days for vehicles, 90 for laptops, 120 for phones, 180 for equipment.',
    'A trained guess is kept between 7 and 365 days. It becomes a date, and the date, the condition, the age and the usage hours become a risk score out of 100.',
  ]),
  k.facts('In numbers', [
    ['6', 'inputs: age, days since the last service, services so far, and three for the category.'],
    ['8', 'training pairs before the regression is used at all.'],
    ['1', 'call to NumPy solves it. No machine learning library.'],
  ]),
];
