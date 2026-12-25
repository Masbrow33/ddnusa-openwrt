'use strict';

const $ = (id) => document.getElementById(id);

function fmtUptime(s) {
  s = Number(s) || 0;
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  if (d > 0) return d + 'h ' + h + 'j ' + m + 'm';
  if (h > 0) return h + 'j ' + m + 'm';
  return m + 'm';
}
function fmtBytes(b) {
  b = Number(b) || 0;
  if (b >= 1073741824) return (b / 1073741824).toFixed(1) + ' GB';
  if (b >= 1048576) return (b / 1048576).toFixed(0) + ' MB';
  return Math.round(b / 1024) + ' KB';
}
function pct(a, b) { return b > 0 ? Math.min(100, Math.round(a / b * 100)) : 0; }
function barClass(p) { return p >= 90 ? 'err' : (p >= 75 ? 'warn' : ''); }

// eMMC life_time: 0x01 = 0–10%, 0x02 = 10–20%, ... 0x0A = 90–100%, 0x0B = habis
function emmcWear(life) {
  const vals = String(life || '').trim().split(/\s+/).map(v => parseInt(v, 16)).filter(n => !isNaN(n));
  if (!vals.length) return { label: '–', pct: 0, note: 'tidak terbaca' };
  const v = Math.max(...vals);
  if (v === 0) return { label: '0–10%', pct: 5, note: 'pemakaian umur eMMC' };
  if (v >= 0x0b) return { label: 'HABIS', pct: 100, note: 'melewati batas umur' };
  const lo = (v - 1) * 10, hi = v * 10;
  return { label: lo + '–' + hi + '%', pct: (lo + hi) / 2, note: 'pemakaian umur eMMC' };
}

function card(title, big, small, barPct, barText, cls) {
  return '<div class="card"><h3>' + title + '</h3>' +
    '<div class="big ' + (cls || '') + '">' + big + '</div>' +
    (small ? '<div class="small">' + small + '</div>' : '') +
    (barPct != null ? '<div class="bar ' + barClass(barPct) + '"><i style="width:' + barPct + '%"></i></div>' : '') +
    (barText ? '<div class="small">' + barText + '</div>' : '') +
    '</div>';
}

function render(s) {
  $('hostline').textContent = s.hostname + ' · ' + s.model + ' · ' + s.release;
  document.title = s.hostname + ' · ddnusa OpenWrt';
  $('foot-left').textContent = 'ddnusa OpenWrt · ' + s.release.replace(/^.*OpenWrt\s*/, '') + ' · ' + s.kernel;
  $('foot-right').textContent = 'diperbarui ' + new Date().toLocaleTimeString('id-ID');
  $('client-count').textContent = s.clients;

  const memUsed = s.mem.total - s.mem.available;
  const memPct = pct(memUsed, s.mem.total);
  const rootUsed = s.root.total - s.root.free;
  const rootPct = pct(rootUsed, s.root.total);
  const wear = emmcWear(s.emmc.life);
  const temp = Number(s.temp_c) || 0;

  let html = '';
  html += card('Uptime', fmtUptime(s.uptime), 'beban ' + s.load.map(x => x.toFixed(2)).join(' / '));
  html += card('Suhu', temp.toFixed(0) + ' °C', temp <= 0 ? 'tidak ada sensor' : (temp >= 75 ? 'panas' : 'normal'), null, null, temp >= 75 ? 'warn' : (temp <= 0 ? 'dim' : ''));
  html += card('RAM', memPct + '%', fmtBytes(memUsed) + ' dari ' + fmtBytes(s.mem.total), memPct);
  html += card('Penyimpanan', rootPct + '%', fmtBytes(rootUsed) + ' dari ' + fmtBytes(s.root.total), rootPct);
  html += card('Umur eMMC', wear.label, wear.note, wear.pct, null, wear.label === '–' ? 'dim' : '');
  html += card('WAN', s.wan.up ? (s.wan.ip || 'tersambung') : 'terputus',
               s.wan.up ? 'proto ' + (s.wan.proto || '-') : 'tidak ada koneksi', null, null, s.wan.up ? '' : 'bad');
  html += card('Tailscale', s.services.tailscale, s.services.tailscale === 'aktif' ? 'layanan jalan' : 'tidak aktif', null, null, s.services.tailscale === 'aktif' ? 'ok' : 'dim');
  html += card('OpenClash', s.services.openclash, s.services.openclash === 'aktif' ? 'proxy jalan' : 'tidak aktif', null, null, s.services.openclash === 'aktif' ? 'ok' : 'dim');

  $('cards').innerHTML = html;
}

// ---------- ubus JSON-RPC (butuh login admin) ----------
const UBUS = '/ubus';

async function ubusCall(sid, obj, method, args) {
  const r = await fetch(UBUS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'call', params: [sid, obj, method, args || {}] })
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  if (j.error) throw new Error(j.error.message || 'ubus error');
  if (j.result && j.result[0] !== 0) throw new Error('ubus code ' + j.result[0]);
  return j.result ? j.result[1] : null;
}

function getSid() {
  return sessionStorage.getItem('ddnusa_sid') || localStorage.getItem('ddnusa_sid');
}
function clearSid() {
  sessionStorage.removeItem('ddnusa_sid');
  localStorage.removeItem('ddnusa_sid');
}

function showLoginCta() {
  const cta = $('login-cta');
  if (cta) cta.innerHTML = '<a class="btn" href="/panel/login.html">Masuk sebagai admin</a>';
}

function showLogout() {
  const cta = $('login-cta');
  if (!cta) return;
  cta.innerHTML = '<a class="btn ghost" href="#" id="logout-btn">Keluar</a>';
  $('logout-btn').addEventListener('click', (ev) => {
    ev.preventDefault();
    clearSid();
    $('clients').textContent = 'Masuk sebagai admin untuk melihat daftar perangkat.';
    showLoginCta();
  });
}

async function loadClients(sid) {
  const d = await ubusCall(sid, 'luci-rpc', 'getDHCPLeases', { family: 0 });
  const leases = (d && d.dhcp_leases) || [];
  const box = $('clients');
  if (!leases.length) { box.textContent = 'Belum ada perangkat yang mengambil DHCP.'; showLogout(); return; }
  let t = '<table><thead><tr><th>Nama</th><th>IP</th><th>MAC</th></tr></thead><tbody>';
  leases.sort((a, b) => String(a.ipaddr).localeCompare(String(b.ipaddr)));
  for (const l of leases) {
    t += '<tr><td>' + (l.hostname || '-') + '</td><td class="mono">' + (l.ipaddr || '-') +
         '</td><td class="mono">' + (l.macaddr || '-') + '</td></tr>';
  }
  box.innerHTML = t + '</tbody></table>';
  showLogout();
}

async function refresh() {
  try {
    const r = await fetch('/cgi-bin/ddnusa-status', { cache: 'no-store' });
    render(await r.json());
  } catch (e) {
    $('hostline').textContent = 'status tidak terbaca: ' + e.message;
  }
  const sid = getSid();
  if (sid) {
    try { await loadClients(sid); }
    catch (e) { clearSid(); showLoginCta(); }
  }
}

refresh();
setInterval(refresh, 10000);
