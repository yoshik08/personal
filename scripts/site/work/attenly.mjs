export default (k) => [
  k.text('Can you skip the next one', [
    'Attenly is university attendance without the university website. Link the ERP account once (the ERP is the college portal) and it keeps attendance, timetable and CGPA up to date. The login captcha is read by a small model on the server.',
    'It is a student project and has nothing to do with KL University officially.',
  ]),
  k.film('hero', 'The attendance screen, then the forecast, timetable and day planner', 'Demo data. The student is invented.'),
  k.demo('Count what you can miss', [
    'The percentage is weighted: lectures and tutorials count 100, practicals 50, skilling sessions 25, then it is rounded up. This is the same arithmetic the app runs.',
    'Change the counts and the target.',
  ], '<div class="at"></div>'),
  k.code({ file: 'lib/math.ts', href: 'https://github.com/yoshik08/attenly/blob/main/lib/math.ts', lang: 'ts', note: ['Rounding up with floating point can turn 7 out of 100 into 8%. A very small epsilon keeps it at 7.'], src: `
export function ceilPct(num: number, den: number): number {
  const v = Math.ceil((num * 100) / den - 1e-9);
  return v === 0 ? 0 : v; // never -0
}` }),
  k.text('A slow website behind it', [
    'ERP pages can take 30 to 45 seconds each. A background job syncs accounts every 10 minutes, so the app usually has an answer before you open it. If a page fails, the last good copy stays.',
    'Sync now answers within 5 seconds. Force sync waits up to four and a half minutes instead of giving up.',
  ]),
  k.film('forecast', 'The forecast screen', 'Forecast marks days ahead, up to the last instruction day, and shows where each course lands.'),
  k.film('plan', 'The day planner', 'Plan the day.'),
  k.film('timetable', 'The weekly timetable', 'The timetable also works as a calendar feed for Apple or Google Calendar.'),
  k.facts('In numbers', [
    ['4', 'kinds of class, each with its own weight.'],
    ['85%', 'is the default target. Any course can have its own.'],
    ['10 min', 'between background syncs.'],
    ['AES-256-GCM', 'encrypts the ERP password before it is stored.'],
  ]),
];
