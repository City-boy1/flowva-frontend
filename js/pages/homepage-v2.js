import api from '../core/api.js';
import AppState from '../core/state.js';

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = (p,c='GHS') => p == null ? 'Price on request' : new Intl.NumberFormat(undefined,{style:'currency',currency:c==='GHS'?'GHS':c,maximumFractionDigits:2}).format(Number(p));
const signedIn = () => Boolean(AppState.getToken?.() || AppState.getUser?.());
const go = (path) => { window.location.href = signedIn() ? path : '/signup.html'; };
let homeData = null, activeFilter = 'All';

function productCard(p) {
  const image = p.thumbnailUrl || p.previewUrl;
  return `<article class="fv-card">
    <a href="/template.html?id=${encodeURIComponent(p.id)}" class="fv-thumb">${image ? `<img src="${esc(image)}" alt="${esc(p.title)}" loading="lazy">` : '<div class="no-image">Preview unavailable</div>'}</a>
    <h3 title="${esc(p.title)}">${esc(p.title || 'Untitled asset')}</h3>
    <div class="fv-card-meta"><span>${esc(p.category || 'Asset')}</span><b>${money(p.price,p.currency)}</b></div>
    <div class="fv-card-by">by ${esc(p.creator?.name || 'Flowva creator')}</div>
  </article>`;
}
function renderProducts(items) {
  const grid = $('#fv-products');
  if (!items?.length) { grid.innerHTML = '<div class="fv-empty">No published assets are available yet. New creator uploads will appear here.</div>'; return; }
  grid.innerHTML = items.slice(0,8).map(productCard).join('');
  const lead = items[0];
  const art = $('#fv-hero-art');
  if (lead) art.innerHTML = `<div class="fv-art-dots"></div><div class="fv-art-lines"></div>
    <div class="fv-product-float"><img src="${esc(lead.thumbnailUrl || lead.previewUrl || '')}" alt="${esc(lead.title)}"><strong>${esc(lead.title)}</strong><small>${money(lead.price,lead.currency)} · ${esc(lead.category || 'Marketplace asset')}</small></div>
    <div class="fv-float-chip fv-chip-top"><b>${esc(lead.creator?.name || 'Flowva creator')}</b>Creator on Flowva</div>
    <div class="fv-float-chip fv-chip-bottom fv-chip-purple">✦ Featured on Flowva</div>`;
}
function renderCategories(categories=[]) {
  const icons = ['⬡','▦','▶','▣'];
  const labels = ['WebGL','UI Kits','Tutorials','Projects'];
  const source = categories.length ? categories : labels.map((name,i)=>({name,description:'Explore published '+name.toLowerCase(),count:0,minimumPrice:null}));
  $('#fv-categories').innerHTML = source.slice(0,4).map((c,i)=>`<a class="fv-category" href="/marketplace.html?category=${encodeURIComponent(c.key || c.name)}"><div class="cat-icon">${icons[i%icons.length]}</div><h3>${esc(c.name)}</h3><p>${esc(c.description || 'Explore creator-made assets and resources.')}</p><small>${Number(c.count||0).toLocaleString()} available · ${c.minimumPrice == null ? 'Explore' : 'From '+money(c.minimumPrice,'GHS')}</small></a>`).join('');
}
async function loadFileTypes() {
  const result = await api.homepage.fileTypes('All');
  const items = result.ok ? (result.data?.fileTypes || []) : [];
  $('#fv-filetypes').innerHTML = items.length
    ? items.map(item => `<span class="fv-file"><b>.${esc(item.extension)}</b><span>${esc(item.name)}</span></span>`).join('')
    : '<span class="fv-file">Supported file formats will appear here when the catalog is available.</span>';
}
function renderStats(stats={}) {
  $('#fv-new-count').textContent = Number(stats.newThisWeek || 0).toLocaleString();
  $('#fv-total-count').textContent = Number(stats.templates || 0).toLocaleString();
}
async function loadHome() {
  $('#fv-products').innerHTML = '<div class="fv-loading">Loading published assets…</div>';
  const result = await api.homepage.get();
  if (!result.ok || !result.data?.data) {
    $('#fv-products').innerHTML = '<div class="fv-empty">Marketplace data could not be loaded. Please refresh in a moment.</div>';
    return;
  }
  homeData = result.data.data;
  renderProducts(homeData.products || []);
  renderCategories(homeData.categories || []);
  renderStats(homeData.stats || {});
}
async function search(q) {
  const term = q.trim();
  if (!term) return loadHome();
  $('#fv-products').innerHTML = '<div class="fv-loading">Searching published assets…</div>';
  const result = await api.homepage.search(term, {limit:24});
  renderProducts(result.ok ? (result.data?.products || []) : []);
  $('#fv-products-title').textContent = 'Search results';
  $('#fv-view-all').href = '/marketplace.html?q='+encodeURIComponent(term);
}
document.addEventListener('DOMContentLoaded', () => {
  const form = $('#fv-search');
  form.addEventListener('submit', e => { e.preventDefault(); search($('#fv-query').value); });
  document.querySelectorAll('[data-search]').forEach(b => b.addEventListener('click', () => { $('#fv-query').value=b.dataset.search; search(b.dataset.search); }));
  $('#fv-view-all').addEventListener('click', e => { if ($('#fv-query').value.trim()) return; });
  $('#fv-ai').addEventListener('click', () => go('/delva.html'));\n  $('#fv-ai-hero').addEventListener('click', () => go('/delva.html'));
  $('#fv-canvas').addEventListener('click', () => go('/studio.html'));
  $('#fv-signup').addEventListener('click', () => go('/signup.html'));
  $('#fv-login').addEventListener('click', () => { window.location.href='/login.html'; });
  $('#fv-menu').addEventListener('click', () => $('#fv-mobile-nav').classList.toggle('open'));
  $('#fv-filter-row').addEventListener('click', e => {
    const button=e.target.closest('[data-filter]'); if(!button) return;
    activeFilter=button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b===button));
    const items=homeData?.products || [];
    renderProducts(activeFilter==='All'?items:items.filter(p=>(p.category||'').toLowerCase().includes(activeFilter.toLowerCase())));
  });
  loadHome();\n  loadFileTypes();
});
