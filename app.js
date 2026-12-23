document.addEventListener('DOMContentLoaded', () => {
  const data = window.REPORT_DATA;
  if (!data) return;

  document.getElementById('title').textContent = data.meta.title;
  document.getElementById('dateLabel').textContent = data.meta.dateLabel;

  const summaryEl = document.getElementById('summary');
  summaryEl.innerHTML = `<h3>📌 焦點摘要</h3><p>${data.meta.summary}</p>`;

  const riskEl = document.getElementById('risk');
  riskEl.innerHTML = `<h3>⚠️ 風控警示</h3><p>${data.meta.risk}</p>`;

  const tickersEl = document.getElementById('topTickers');
  if (data.meta.topTickers) {
    tickersEl.innerHTML = '<h3>🔥 熱門標的</h3>' + data.meta.topTickers.map(t => `<span class=\"ticker\">${t.ticker} (${t.count})</span>`).join(' ');
  }

  const postsEl = document.getElementById('posts');
  data.posts.forEach(post => {
    const author = data.authors.find(a => a.handle === post.handle) || { displayName: post.handle, avatar: '' };
    const div = document.createElement('div');
    div.className = 'post';
    let html = `<div><strong>${author.displayName}</strong> ${post.handle}</div>`;
    html += `<div class=\"zh\">${post.zh}</div>`;
    html += `<div class=\"orig\">${post.orig}</div>`;
    if (post.tickers && post.tickers.length) {
      html += `<div>${post.tickers.map(t => `<span class=\"ticker\">${t}</span>`).join(' ')}</div>`;
    }
    if (post.images && post.images.length) {
      post.images.forEach(img => {
        html += `<img src=\"${img.src}\" alt=\"${img.alt || ''}\">`;
      });
    }
    html += `<div class=\"meta\">${post.gmt} · ${post.eng} · <a href=\"${post.url}\" target=\"_blank\">原文連結</a></div>`;
    div.innerHTML = html;
    postsEl.appendChild(div);
  });

  const timeline = document.getElementById('timeline');
  data.authors.forEach(a => {
    const p = document.createElement('div');
    p.textContent = `${a.displayName} (${a.postCount})`;
    p.style.marginBottom = '0.5rem';
    timeline.appendChild(p);
  });
});
