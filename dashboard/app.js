// Token Launch Radar — dark dashboard, radar-2 model, model sandbox.
// Reads window.RADAR (data.js, written by main.ts). No network.
(function () {
  'use strict';
  var DATA = window.RADAR;
  if (!DATA) return;
  var app = document.getElementById('board');
  var state = { q: '', category: 'all', chain: 'all', tab: 'pre-token', sort: 'implied', dir: -1, selected: null, weight: 0.45, scale: 1 };
  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usd.format(n);
  }
  function fmtPct(n) { if (n === null || n === undefined || !isFinite(n)) return 'n/a'; return (n > 0 ? '+' : '') + n.toFixed(2) + '%'; }
  function fmtAge(d) { if (d === null || d === undefined) return 'unknown'; if (d >= 365) return (d / 365).toFixed(1) + 'y'; return Math.max(0, Math.round(d)) + 'd'; }
  function growthPct(row) { return (row.growth_multiplier - 1) / 0.45 * 100; }
  // Sandbox recompute: same formula as lib/model.ts, with the slider values.
  function impliedOf(row) {
    var g = Math.min(150, Math.max(-40, growthPct(row)));
    var gm = 1 + (g / 100) * state.weight;
    return Math.max(1, Math.round(row.tvl_usd * row.comp_multiple * state.scale * gm * row.maturity_multiplier * row.breadth_multiplier));
  }
  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') node.className = attrs[k];
      else if (k === 'text') node.textContent = attrs[k];
      else if (k === 'html') node.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) node.appendChild(x); }); else if (typeof c === 'string') node.appendChild(document.createTextNode(c)); else node.appendChild(c);
    }
    return node;
  }
  // Farm plan, mirrored from lib/model.ts: category, chains, TVL and age decide it.
  function chainOf(p) { return p.chains && p.chains.length ? p.chains[0] : 'its main chain'; }
  function capitalFor(p) { if (p.tvl_usd >= 5e9) return 250; if (p.tvl_usd >= 1e9) return 150; if (p.tvl_usd >= 1e8) return 100; return 50; }
  function holdFor(age) { if (age === null || age === undefined) return 45; if (age < 180) return 60; if (age < 365) return 45; return 30; }
  function gasFor(ch) { return ['Base', 'Arbitrum', 'Optimism', 'Solana', 'Polygon', 'Berachain', 'Sonic'].indexOf(ch) >= 0 ? 'under $1' : 'about $3'; }
  function actionFor(p, cap, ch) {
    var c = (p.category || '').toLowerCase(), n = p.name;
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) return 'Supply $' + cap + ' of USDC to ' + n + ' on ' + ch + ' and borrow a small amount against it, then repay it.';
    if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0 || c.indexOf('leveraged farm') >= 0) return 'Provide $' + cap + ' of liquidity to ' + n + "'s main pool on " + ch + ' and keep the position in range.';
    if (c.indexOf('bridge') >= 0) return 'Bridge $' + cap + ' of USDC to ' + ch + ' through ' + n + ', then use the bridged funds in its app once.';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) return 'Stake $' + cap + " of the chain's staking asset through " + n + ' and keep the receipt token.';
    if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0) return 'Deposit $' + cap + ' of USDC as margin on ' + n + ' and open one small hedged position.';
    if (c.indexOf('prediction') >= 0) return 'Fund $' + cap + ' and place one small market position on ' + n + ', then settle it.';
    if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0) return 'Deposit $' + cap + ' into a ' + n + ' vault on ' + ch + ' and keep the vault shares.';
    if (c.indexOf('stable') >= 0) return 'Mint or deposit $' + cap + ' of the stable asset through ' + n + ' on ' + ch + ' and hold it.';
    if (c.indexOf('rwa') >= 0) return 'Mint $' + cap + " of the protocol's yield asset on " + ch + ' and hold it through one yield cycle.';
    if (c.indexOf('insurance') >= 0) return 'Buy $' + cap + ' of cover from ' + n + ' on ' + ch + ' and keep the policy active.';
    if (c.indexOf('basis') >= 0) return 'Deposit $' + cap + " into " + n + "'s basis position on " + ch + ' and hold it through one funding cycle.';
    return 'Deposit $' + cap + ' of USDC into ' + n + ' on ' + ch + ' and keep the position open.';
  }
  function secondFor(p, cap, ch) {
    var c = (p.category || '').toLowerCase(), n = p.name;
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0) return 'Swap $' + Math.round(cap / 2) + ' of assets inside ' + n + ' on ' + ch + ' so the wallet shows more than one action type.';
    if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0) return 'Swap $' + Math.round(cap / 2) + ' through ' + n + "'s router on " + ch + ' and add the receipt to your farm log.';
    if (c.indexOf('bridge') >= 0) return 'Bridge a second, smaller amount back through ' + n + ' to show round-trip use.';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) return 'Vote once with the staked position on ' + n + ' if it opens a governance vote.';
    return 'Make one swap or vote inside ' + n + ' on ' + ch + ' so the wallet shows a second action type.';
  }
  function farmSteps(p) {
    var ch = chainOf(p), cap = capitalFor(p), hold = holdFor(p.age_days), gas = gasFor(ch), ch2 = p.chains && p.chains.length > 1 ? p.chains[1] : ch;
    var steps = [
      { text: 'Use a fresh wallet that holds only the funds you plan to farm, write its seed phrase on paper, and never paste it anywhere.', cost: 'no fee to set up', time: '10 minutes' },
      { text: 'Bridge or send $' + cap + ' of USDC to ' + ch + ' from an exchange, keeping ' + gas + ' of gas aside for the first transaction.', cost: '$' + cap + ' of capital plus ' + gas + ' of gas', time: '15 minutes' },
      { text: actionFor(p, cap, ch), cost: '$' + cap + ' of capital and about ' + gas + ' of gas', time: '20 minutes to set up' },
      { text: secondFor(p, cap, ch2), cost: 'about $' + Math.round(cap / 2) + ' moved, ' + gas + ' of gas', time: '10 minutes' },
      { text: 'Do one qualifying action each week, such as a deposit, a swap, a borrow or a vote, and never leave the wallet idle for a whole month.', cost: 'about ' + gas + ' of gas a week', time: '10 minutes a week' },
      { text: 'Hold the core position for at least ' + hold + ' days so the activity is counted in more than one snapshot, and check the position weekly.', cost: 'the $' + cap + ' stays in the position', time: hold + ' days' },
      { text: "Before you withdraw, open the protocol's own points or rewards page from its official site and claim only from the link it publishes.", cost: 'no fee to check, and never pay to claim', time: '10 minutes' },
      { text: 'Plan the exit now: unwind in two halves a week apart, keep the farm log with wallet, dates and every transaction, and stop if gas or fees pass 10% of the position.', cost: 'two withdrawals, each about ' + gas + ' of gas', time: '15 minutes to unwind' }
    ];
    return steps.map(function (s) { var t = s.text + ' Cost: ' + s.cost + '. Time: ' + s.time + '.'; return t.length > 600 ? t.slice(0, 596) + '...' : t; });
  }
  function readHash() {
    var h = window.location.hash.replace(/^#/, ''); if (!h) return;
    var ps = new URLSearchParams(h);
    if (ps.get('q')) state.q = ps.get('q');
    if (ps.get('p')) state.selected = ps.get('p');
    if (ps.get('category')) state.category = ps.get('category');
    if (ps.get('chain')) state.chain = ps.get('chain');
  }
  function writeHash() {
    var ps = new URLSearchParams();
    if (state.q) ps.set('q', state.q);
    if (state.category !== 'all') ps.set('category', state.category);
    if (state.chain !== 'all') ps.set('chain', state.chain);
    if (state.selected) ps.set('p', state.selected);
    var n = ps.toString();
    window.history.replaceState(null, '', n ? '#' + n : window.location.pathname + window.location.search);
  }
  function filtered() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (state.chain !== 'all' && !(r.chains || []).includes(state.chain)) return false;
      if (!q) return true;
      return [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
    }).map(function (r) { return { row: r, implied: impliedOf(r) }; });
  }
  function sorted(list) {
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (state.sort === 'name') { av = a.row.name.toLowerCase(); bv = b.row.name.toLowerCase(); }
      else if (state.sort === 'tvl') { av = a.row.tvl_usd; bv = b.row.tvl_usd; }
      else if (state.sort === 'growth') { av = a.row.change_7d === null ? -Infinity : a.row.change_7d; bv = b.row.change_7d === null ? -Infinity : b.row.change_7d; }
      else if (state.sort === 'age') { av = a.row.age_days === null ? Infinity : a.row.age_days; bv = b.row.age_days === null ? Infinity : b.row.age_days; }
      else { av = a.implied; bv = b.implied; }
      if (av < bv) return -state.dir; if (av > bv) return state.dir;
      return a.row.slug < b.row.slug ? -1 : 1;
    });
  }
  function header() {
    return el('header', { class: 'top' },
      el('div', { class: 'brand' }, el('span', { class: 'radar' }), el('div', null, el('b', { text: 'Token Launch Radar' }), el('span', { text: 'radar-2 · comparable multiples · snapshot ' + DATA.as_of }))),
      el('div', { class: 'top-meta' }, el('span', null, 'Watchlist ', el('b', { text: String(DATA.watchlist_size) })), el('span', null, 'Board ', el('b', { text: String(DATA.board_size) })), el('span', null, 'Early ', el('b', { text: String(DATA.early_size) })), el('span', null, 'Live ', el('b', { text: String(DATA.live_size) })))
    );
  }
  function lede() {
    return el('section', { class: 'lede' },
      el('div', null, el('span', { class: 'pill', text: 'PRE-TOKEN · NO TOKEN ON RECORD' }),
        el('h1', { text: 'Which protocol is worth farming next?' }),
        el('p', { text: 'Every protocol with at least $50M of TVL and no token on record, ranked by implied value — what its token would be worth if it traded at the median market-cap / TVL of live protocols in its own category. The early radar adds ' + DATA.early_size + ' pre-token protocols below that floor. Implied value is a model, not a promise.' })),
      el('div', null, el('div', { class: 'card' }, el('span', { class: 'rank', text: 'MODEL' }), el('b', { text: 'Comparables, not a fixed multiple' }), el('span', { class: 'sub', text: 'Median live mcap / TVL per category, clamped 0.05–0.60. Growth, age and chain breadth adjust it. No name is special-cased.' })))
    );
  }
  function spotlight() {
    var top = sorted(DATA.rows.map(function (r) { return { row: r, implied: impliedOf(r) }; })).slice(0, 3);
    var max = top[0] ? top[0].implied : 1;
    return el('div', { class: 'spot' }, top.map(function (x, i) {
      return el('div', { class: 'card', onclick: function () { openDetail(x.row.slug); } },
        el('span', { class: 'rank', text: 'RANK ' + (i + 1) }), el('b', { text: x.row.name }),
        el('div', { class: 'big', text: fmtUsd(x.implied) }),
        el('span', { class: 'sub', text: (x.row.category || 'Other') + ' · TVL ' + fmtUsd(x.row.tvl_usd) + ' · ' + fmtPct(x.row.change_7d) + ' in 7d · ' + (x.row.chains || []).slice(0, 2).join(', ') }),
        el('div', { class: 'meter' }, el('i', { style: 'width:' + Math.max(4, Math.round(x.implied / max * 100)) + '%' })));
    }));
  }
  function controls() {
    var cats = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chains = Array.from(new Set(DATA.rows.flatMap(function (r) { return r.chains || []; }))).sort();
    var search = el('input', { type: 'search', placeholder: 'Search name, category or chain', value: state.q, 'aria-label': 'Search the board' });
    search.addEventListener('input', function () { state.q = search.value; writeHash(); render(); });
    var cat = el('select', { 'aria-label': 'Filter by category' }, el('option', { value: 'all', text: 'All categories' }), cats.map(function (c) { return el('option', { value: c, text: c, selected: c === state.category ? 'selected' : null }); }));
    cat.addEventListener('change', function () { state.category = cat.value; writeHash(); render(); });
    var ch = el('select', { 'aria-label': 'Filter by chain' }, el('option', { value: 'all', text: 'All chains' }), chains.map(function (c) { return el('option', { value: c, text: c, selected: c === state.chain ? 'selected' : null }); }));
    ch.addEventListener('change', function () { state.chain = ch.value; writeHash(); render(); });
    var pre = el('button', { type: 'button', 'aria-pressed': state.tab === 'pre-token' ? 'true' : 'false', text: 'Pre-token', onclick: function () { state.tab = 'pre-token'; render(); } });
    var live = el('button', { type: 'button', 'aria-pressed': state.tab === 'live' ? 'true' : 'false', text: 'Live token', onclick: function () { state.tab = 'live'; render(); } });
    return el('div', { class: 'controls' },
      el('div', { class: 'field' }, el('label', { text: 'Search' }), search),
      el('div', { class: 'field' }, el('label', { text: 'Category' }), cat),
      el('div', { class: 'field' }, el('label', { text: 'Chain' }), ch),
      el('div', { class: 'field' }, el('span', { class: 'sub', text: 'Token status' }), el('div', { class: 'tabs' }, pre, live)),
      el('span', { class: 'count', text: state.tab === 'pre-token' ? filtered().length + ' rows shown' : DATA.live.length + ' live-token protocols' }));
  }
  function sandbox() {
    var w = el('input', { type: 'range', min: '0', max: '0.9', step: '0.05', value: String(state.weight), 'aria-label': 'Growth weight' });
    var s = el('input', { type: 'range', min: '0.5', max: '1.5', step: '0.05', value: String(state.scale), 'aria-label': 'Comparable scale' });
    var wo = el('output', { text: 'growth weight ' + state.weight.toFixed(2) });
    var so = el('output', { text: 'comparable scale ' + state.scale.toFixed(2) + 'x' });
    w.addEventListener('input', function () { state.weight = parseFloat(w.value); wo.textContent = 'growth weight ' + state.weight.toFixed(2); render(); });
    s.addEventListener('input', function () { state.scale = parseFloat(s.value); so.textContent = 'comparable scale ' + state.scale.toFixed(2) + 'x'; render(); });
    return el('div', { class: 'sandbox' },
      el('span', { class: 'sub', text: 'Model sandbox — drag to re-rank the board live:' }),
      el('label', null, 'Growth weight', w, wo),
      el('label', null, 'Comparable scale', s, so),
      el('button', { class: 'button', type: 'button', text: 'Reset', onclick: function () { state.weight = 0.45; state.scale = 1; render(); } }));
  }
  function sortHeader(key, label) {
    return el('th', { scope: 'col' }, el('button', { type: 'button', onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = -1; } render(); } }, label, state.sort === key ? el('span', { text: state.dir < 0 ? ' v' : ' ^' }) : null));
  }
  function boardTable() {
    var list = sorted(filtered());
    if (!list.length) return el('div', { class: 'panel' }, el('div', { class: 'empty' }, el('h2', { text: 'No protocol matches that filter' }), el('p', { text: 'Clear the search or pick another category or chain.' }), el('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; writeHash(); render(); } })));
    var max = list[0].implied || 1;
    var tbody = el('tbody');
    list.forEach(function (x, i) {
      var r = x.row;
      var tr = el('tr', { 'data-selected': state.selected === r.slug ? 'true' : 'false', tabindex: '0', onclick: function () { openDetail(r.slug); }, onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } } },
        el('td', { class: 'num', text: String(i + 1) }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') }))),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', null, el('div', { class: 'implied' }, el('div', { class: 'bar' }, el('i', { style: 'width:' + Math.max(3, Math.round(x.implied / max * 100)) + '%' })), el('span', { class: 'num', text: fmtUsd(x.implied) }))),
        el('td', null, el('span', { class: 'tag ' + (x.implied >= 1e8 ? 'hot' : ''), text: x.implied >= 1e8 ? 'top signal' : 'no token' }))
      );
      tbody.appendChild(tr);
    });
    return el('div', { class: 'panel' }, el('div', { class: 'table-wrap' }, el('table', null,
      el('caption', { class: 'sub', text: 'Pre-token protocols, strongest implied value first. Select a row for its model breakdown and 8-step farm plan.' }),
      el('thead', null, el('tr', null, sortHeader('implied', 'Rank'), sortHeader('name', 'Protocol'), sortHeader('tvl', 'TVL'), sortHeader('growth', '7d'), sortHeader('age', 'Age'), sortHeader('implied', 'Implied value'), el('th', { scope: 'col', text: 'Signal' }))),
      tbody)));
  }
  function liveTable() {
    var tbody = el('tbody');
    DATA.live.forEach(function (r) {
      tbody.appendChild(el('tr', null, el('td', { class: 'num', text: 'live' }), el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') }))), el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }), el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }), el('td', { class: 'num', text: fmtUsd(r.mcap_usd) }), el('td', null, el('span', { class: 'tag', text: 'already trades' }))));
    });
    return el('div', { class: 'panel' }, el('div', { class: 'table-wrap' }, el('table', null, el('caption', { class: 'sub', text: 'Token live: these protocols already trade, so their market cap is a fact, not a model. They are set aside from the pre-token ranking — and they are the comparables the model is built from.' }), el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Status' }), el('th', { scope: 'col', text: 'Protocol' }), el('th', { scope: 'col', text: 'TVL' }), el('th', { scope: 'col', text: '7d' }), el('th', { scope: 'col', text: 'Market cap' }), el('th', { scope: 'col', text: 'Token' }))), tbody)));
  }
  function modelPanel() {
    var m = DATA.model;
    var comps = Object.entries(DATA.category_multiples || {}).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 12);
    return el('section', { class: 'panel model' },
      el('h2', { text: 'How implied value is computed — radar-2' }),
      el('p', { class: 'sub', text: 'One function scores every row, from the snapshot figures only. No protocol name is special-cased.' }),
      el('div', { class: 'formula' }, 'implied = round( tvl_usd x comp(category) x (1 + clamp(change_7d, ' + m.growth_floor + ', ' + m.growth_cap + ') / 100 x ' + m.growth_weight + ') x (' + m.maturity_floor + ' + ' + m.maturity_range + ' x sqrt(min(age_days, ' + m.maturity_days + ') / ' + m.maturity_days + ')) x (1 + 0.04 x min(chains - 1, 4)) )'),
      el('p', { class: 'sub', text: 'comp(category) is the median market-cap / TVL of live-token protocols in that category, clamped to 0.05–0.60; categories with fewer than 3 live comparables use the global median. Age is time since first listing; unknown age uses ' + m.unknown_age_days + ' days.' }),
      el('div', { class: 'comps' }, comps.map(function (kv) { return el('span', null, kv[0] + ' ', el('b', { text: 'x' + kv[1].toFixed(2) })); })));
  }
  var dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); });
  function openDetail(slug) {
    var row = DATA.rows.filter(function (r) { return r.slug === slug; })[0];
    if (!row) return;
    state.selected = slug; writeHash();
    var implied = impliedOf(row);
    var steps = farmSteps(row);
    var cap = capitalFor(row);
    dialog.textContent = '';
    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null, el('span', { class: 'sub', text: 'Rank ' + row.rank + ' of ' + DATA.board_size }), el('h2', { id: 'detail-title', text: row.name }), el('p', { class: 'sub', text: (row.category || 'Other') + ' on ' + (row.chains && row.chains.length ? row.chains.join(', ') : 'an unnamed chain') })),
      el('button', { class: 'close', type: 'button', 'aria-label': 'Close details', text: 'Close', onclick: function () { dialog.close(); } })));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Implied value — model breakdown' }),
      el('div', { class: 'equation' },
        el('div', null, el('span', { text: 'TVL' }), el('b', { class: 'num', text: fmtUsd(row.tvl_usd) })),
        el('div', null, el('span', { text: 'Comparable multiple (' + (row.category || 'Other') + ')' }), el('b', { class: 'num', text: 'x' + row.comp_multiple.toFixed(2) })),
        el('div', null, el('span', { text: 'Seven-day growth' }), el('b', { class: 'num', text: fmtPct(row.change_7d) })),
        el('div', null, el('span', { text: 'Growth multiplier' }), el('b', { class: 'num', text: String(row.growth_multiplier) })),
        el('div', null, el('span', { text: 'Maturity multiplier' }), el('b', { class: 'num', text: String(row.maturity_multiplier) })),
        el('div', null, el('span', { text: 'Chain breadth multiplier' }), el('b', { class: 'num', text: String(row.breadth_multiplier) })),
        el('div', null, el('span', { text: 'Age with no token' }), el('b', { class: 'num', text: fmtAge(row.age_days) })),
        el('div', null, el('span', { text: 'Implied value' }), el('b', { class: 'num', text: fmtUsd(implied) }))),
      el('div', { class: 'meter' }, el('i', { style: 'width:' + Math.min(100, Math.round(implied / (DATA.rows[0] ? impliedOf(DATA.rows[0]) : 1) * 100)) + '%' })),
      el('p', { class: 'sub', text: 'Model radar-2: the same function scores every protocol. This is an estimate, not a price, and it never predicts whether or when a token is issued.' })));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Farm plan — 8 steps' }),
      el('ol', { class: 'steps' }, steps.map(function (s) { var at = s.indexOf(' Cost: '); return el('li', null, el('b', { text: at >= 0 ? s.slice(0, at) : s }), el('span', { class: 'cost', text: at >= 0 ? s.slice(at + 1) : '' })); })),
      el('div', { class: 'total', text: 'Plan total: about $' + cap + ' of capital · hold ' + holdFor(row.age_days) + ' days · gas roughly $1–$3 per transaction on ' + chainOf(row) })));
    if (typeof dialog.showModal === 'function') { if (!dialog.open) dialog.showModal(); } else dialog.setAttribute('open', '');
  }
  function render() {
    app.textContent = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(header()); shell.appendChild(lede()); shell.appendChild(spotlight());
    shell.appendChild(controls()); shell.appendChild(sandbox());
    shell.appendChild(state.tab === 'pre-token' ? boardTable() : liveTable());
    if (state.tab === 'pre-token') shell.appendChild(modelPanel());
    app.appendChild(shell); app.setAttribute('aria-busy', 'false');
    if (!dialog.isConnected) app.appendChild(dialog);
    if (state.selected) openDetail(state.selected);
  }
  readHash(); render();
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dialog.open) dialog.close(); });
})();
