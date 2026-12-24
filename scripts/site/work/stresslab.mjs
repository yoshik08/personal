export default (k) => [
  k.text('Load the machine, watch what gives', [
    'STRESSLAB puts load on a processor and memory from a browser tab and measures what happens. It was built by a team of three for an operating systems hackathon; the telemetry engine, live charts and stability score are the part made here.',
    'The heavy work runs in Web Workers, which are background threads, so the page that draws the charts stays free.',
  ]),
  k.demo('One number for steadiness', [
    'Every half second the score takes the last twenty samples, divides their spread by their mean, and takes points off for it. This is the project\'s formula, fed here by one worker and your browser.',
    'Press run. It stops by itself after six seconds.',
  ], `<div class="sl"><button class="btn" type="button">Run for 6 s</button><dl><div><dt>Stability</dt><dd data-v="score">100</dd></div><div><dt>Batches per sample</dt><dd data-v="ops">0</dd></div><div><dt>Frame delay</dt><dd data-v="frame">0 ms</dd></div><div><dt>Event loop lag</dt><dd data-v="lag">0 ms</dd></div></dl><canvas width="900" height="220" aria-label="Work done per half second"></canvas></div>`),
  k.code({ file: 'app.js', href: 'https://github.com/yoshik08/OS_Hackathon/blob/main/app.js', lang: 'js', note: 'The score. <b>cv</b> is the standard deviation over the mean, so a fast machine and a slow one are judged the same way. Slow batches cost another fifteen points.', src: `
const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
const variance = samples.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / samples.length;
const stdDev = Math.sqrt(variance);
const cv = mean > 0 ? (stdDev / mean) : 0;

let score = Math.max(10, Math.min(100, Math.round(100 - (cv * 90))));
// Penalize high latency
if (State.telemetry.avgLatencyMs > 2.0) score = Math.max(5, score - 15);` }),
];
