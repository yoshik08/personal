const root = document.querySelector('.tg');
if (root) {
  const SW = [['ads', 'Hide sponsored posts'], ['sug', 'Hide suggested posts'], ['likes', 'Hide like counts'], ['auto', 'Stop autoplay'], ['seen', 'Hold read receipts']];
  const post = (who, hue, kind, extra = '') => `<article class="p ${kind}"><header><i style="--h:${hue}"></i><b>${who}</b><small>${kind === 'ad' ? 'Sponsored' : kind === 'sg' ? 'Suggested for you' : ''}</small></header><div class="img" style="--h:${hue}">${extra}</div><footer><span class="heart"></span><span class="n">${(hue * 37) % 900 + 41} likes</span></footer></article>`;
  root.innerHTML = `<div class="tg-feed"><div class="tg-scroll">${post('paper.kites', 210, '', '<span class="vid"><u></u></span>')}${post('buy.more.socks', 40, 'ad')}${post('moss_and_stone', 140, '')}${post('you.might.like', 300, 'sg')}${post('night.bus', 260, '')}</div></div>
  <div class="tg-side">${SW.map(([k, l]) => `<button type="button" role="switch" aria-checked="false" data-k="${k}"><span>${l}</span><i></i></button>`).join('')}
  <div class="tg-dm"><b>juniper</b><p>are we still on for saturday</p><em>Seen</em></div></div>`;
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const on = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', on);
    root.classList.toggle('no-' + b.dataset.k, on);
    if (b.dataset.k === 'seen') root.querySelector('.tg-dm em').textContent = on ? 'Read by you. Not reported.' : 'Seen';
  });
}
