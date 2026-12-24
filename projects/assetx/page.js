// The eight tables of backend/schema.sql and their foreign keys.
const T = {
  departments: [20, 30, 'Name, code, location, budget. The budget cannot go below zero.'],
  employees: [270, 30, 'Staff number, name, contact, designation, status. Belongs to a department.'],
  users: [520, 30, 'Logins: password hash and a role, admin or employee.'],
  asset_categories: [20, 370, 'Category name, code, description.'],
  assets: [270, 250, 'Tag, serial number, cost, warranty, status. Belongs to a category.'],
  asset_allocations: [520, 190, 'Who holds which asset, from when, and the condition it came back in.'],
  maintenance_records: [270, 430, 'Repairs and upgrades: vendor, cost, dates, status.'],
  asset_audit_logs: [520, 350, 'What was done, to which asset, by which user, and when.'],
};
const F = [['employees', 'departments', 'department_id'], ['users', 'employees', 'emp_id'], ['assets', 'asset_categories', 'category_id'], ['asset_allocations', 'assets', 'asset_id'], ['asset_allocations', 'employees', 'emp_id'], ['asset_allocations', 'users', 'allocated_by_user_id'], ['maintenance_records', 'assets', 'asset_id'], ['asset_audit_logs', 'assets', 'asset_id'], ['asset_audit_logs', 'users', 'performed_by_user_id']];
const root = document.querySelector('.ax');
if (root) {
  const mid = (n) => [T[n][0] + 100, T[n][1] + 28];
  root.innerHTML = `<svg viewBox="0 0 740 510" role="group" aria-label="Database schema">${F.map(([a, b]) => `<line data-a="${a}" data-b="${b}" x1="${mid(a)[0]}" y1="${mid(a)[1]}" x2="${mid(b)[0]}" y2="${mid(b)[1]}"/>`).join('')}${Object.entries(T).map(([n, [x, y]]) => `<g tabindex="0" role="button" data-t="${n}"><rect x="${x}" y="${y}" width="200" height="56" rx="10"/><text x="${x + 100}" y="${y + 34}">${n}</text></g>`).join('')}</svg><p class="ax-s" aria-live="polite"></p>`;
  const say = root.querySelector('p');
  const pick = (n) => {
    const near = new Set([n]);
    root.querySelectorAll('line').forEach((l) => { const on = l.dataset.a === n || l.dataset.b === n; l.classList.toggle('on', on); if (on) near.add(l.dataset.a).add(l.dataset.b); });
    root.querySelectorAll('g').forEach((g) => { g.classList.toggle('on', g.dataset.t === n); g.classList.toggle('near', near.has(g.dataset.t)); });
    const keys = F.filter((f) => f[0] === n).map((f) => `${f[2]} → ${f[1]}`).join(', ');
    say.innerHTML = `<b>${n}</b> ${T[n][2]}<br>${keys || 'Points at nothing. Others point here.'}`;
  };
  root.querySelectorAll('g').forEach((g) => ['pointerenter', 'click', 'focus'].forEach((e) => g.addEventListener(e, () => pick(g.dataset.t))));
  pick('asset_allocations');
}
