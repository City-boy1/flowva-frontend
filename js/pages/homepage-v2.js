import api from '../core/api.js';
import AppState from '../core/state.js';

const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const money = (price,currency='GHS') => price == null ? 'Price on request' : new Intl.NumberFormat(undefined,{style:'currency',currency:currency==='GHS'?'GHS':currency,maximumFractionDigits:2}).format(Number(price));
const signedIn = () => Boolean(AppState.isLoggedIn?.() || AppState.getToken?.() || AppState.getUser?.());
const go = path => { window.location.href = signedIn() ? path : '/signup.html'; };
async function openDelva(button) {
  if (!signedIn()) { window.location.href='/signup.html'; return; }
  const original = button.textContent;
  button.disabled = true;
  try {
    const result = await api.post('/delva/session-ticket',{});
    const ticket = result.data?.data?.ticket;
    if (!result.ok || !ticket) throw new Error(result.error || 'Could not open DELVA right now.');
    const target = new URL('https://city-boy1.github.io/Delva-AI/');
    target.hash = new URLSearchParams({flowva_ticket:ticket}).toString();
    window.location.href = target.toString();
  } catch (error) {
    button.disabled = false;
    button.textContent = original;
    window.alert(error.message || 'Could not connect to DELVA. Please try again.');
  }
}
let homeData = null;
let currentProducts = [];
let allFileTypes = [];

function productCard(product) {
  const image = product.thumbnailUrl || product.previewUrl;
  const creator = product.creator?.name;
  const rating = product.rating == null ? '' : `<span class="fv-card-rating">★ ${Number(product.rating).toFixed(1)}</span>`;
  return `<article class="fv-card">
    <a href="/marketplace.html?template=${encodeURIComponent(product.id)}" class="fv-thumb" aria-label="View ${esc(product.title)}">${image ? `<img src="${esc(image)}" alt="${esc(product.title)}" loading="lazy" decoding="async">` : '<div class="no-image">Preview unavailable</div>'}</a>
    <h3 title="${esc(product.title)}">${esc(product.title || 'Untitled asset')}</h3>
    <div class="fv-card-meta"><span>${esc(product.category || 'Asset')} ${rating}</span><b>${money(product.price,product.currency)}</b></div>
    <div class="fv-card-by">${creator ? `by ${esc(creator)}` : 'Creator details unavailable'}</div>
    ${product.likesCount != null || product.salesCount != null ? `<div class="fv-card-stats">${Number(product.likesCount||0).toLocaleString()} likes · ${Number(product.salesCount||0).toLocaleString()} sold</div>` : ''}
  </article>`;
}
function renderProducts(items, target='#fv-products') {
  const grid = $(target);
  if (!grid) return;
  if (!items?.length) {
    grid.innerHTML = '<div class="fv-empty">No published assets are available in this section yet. New approved creator uploads will appear here.</div>';
    return;
  }
  grid.innerHTML = items.slice(0,8).map(productCard).join('');
}
function renderHeroPreview(items) {
  const lead = items?.[0];
  if (!lead) return;
  const art = $('#fv-hero-art');
  const image = lead.thumbnailUrl || lead.previewUrl;
  art.innerHTML = `<div class="fv-art-dots"></div><div class="fv-art-lines"></div>
    <div class="fv-product-float">${image ? `<img src="${esc(image)}" alt="${esc(lead.title)}" fetchpriority="high">` : '<div class="no-image">Preview unavailable</div>'}<strong>${esc(lead.title)}</strong><small>${money(lead.price,lead.currency)} · ${esc(lead.category || 'Marketplace asset')} · ${Number(lead.likesCount||0).toLocaleString()} likes · ${Number(lead.salesCount||0).toLocaleString()} sold</small></div>
    <div class="fv-float-chip fv-chip-top"><b>${esc(lead.creator?.name || 'Flowva creator')}</b>${esc(lead.category || 'Creator asset')}</div>
    <div class="fv-float-chip fv-chip-bottom fv-chip-purple">✦ Published on Flowva</div>`;
}
function renderCategories(categories=[]) {
  const icons = {templates:'▦',animations:'▶',whiteboard:'✎'};
  $('#fv-categories').innerHTML = categories.map(category => `<a class="fv-category" href="/marketplace.html?category=${encodeURIComponent(category.key)}">
    <div class="cat-icon">${icons[category.key] || '✦'}</div><h3>${esc(category.name)}</h3>
    <p>${esc(category.description)}</p>
    <small>${Number(category.count || 0).toLocaleString()} available ${category.minimumPrice == null ? '' : ' · From '+money(category.minimumPrice,'GHS')}</small>
  </a>`).join('') || '<div class="fv-empty">Marketplace categories are not available yet.</div>';
}
function renderStats(stats={}) {
  $('#fv-new-count').textContent = Number(stats.newThisWeek || 0).toLocaleString();
  $('#fv-total-count').textContent = Number(stats.templates || 0).toLocaleString();
  $('#fv-creators-count').textContent = Number(stats.verifiedCreators || 0).toLocaleString();
  $('#fv-rating').textContent = stats.averageRating == null ? '—' : `${Number(stats.averageRating).toFixed(1)}/5 ★`;
  const avatars = stats.creatorAvatars || [];
  $('#fv-creator-avatars').innerHTML = avatars.length
    ? avatars.map(person => person.avatarUrl ? `<img class="fv-avatar" src="${esc(person.avatarUrl)}" alt="${esc(person.name || 'Flowva creator')}" loading="lazy">` : '').join('') + '<span>Trusted by creators worldwide</span>'
    : '<span>Trusted by creators worldwide</span>';
}
const simpleIconSlugs = {
  'adobe-photoshop':'adobephotoshop','adobe-illustrator':'adobeillustrator','adobe-indesign':'adobeindesign',
  coreldraw:'coreldraw',affinity:'affinity','sketch':'sketch','figma':'figma','adobe-after-effects':'adobeaftereffects',
  'adobe-premiere-pro':'adobepremierepro','davinci-resolve':'davinciresolve','final-cut-pro':'finalcutpro',
  blender:'blender','cinema-4d':'maxon','3ds-max':'autodesk',maya:'autodesk','adobe-animate':'adobeanimate',
  spine:'spine','adobe-acrobat':'adobeacrobatreader',gltf:'gltf',autodesk:'autodesk',pixellab:'pixellab',
  ibispaint:'ibispaint',picsart:'picsart','godaddy-studio':'godaddy','alight-motion':'alightmotion',
  kinemaster:'kinemaster','vn-editor':'vn',capcut:'capcut'
};
async function loadFileTypes(category='All') {
  const target = $('#fv-filetypes');
  try {
    const result = await api.homepage.fileTypes(category);
    const items = result.ok ? (result.data?.fileTypes || []) : [];
    if (category === 'All') allFileTypes = items;
    target.innerHTML = items.length
      ? items.map(item => { const slug = simpleIconSlugs[item.iconKey]; const icon = item.iconUrl || (slug ? `https://cdn.simpleicons.org/${slug}` : ''); return `<div class="fv-file"><span class="fv-file-mark">${icon ? `<img src="${esc(icon)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<b>.${esc(item.extension)}</b></span><span class="fv-file-name">${esc(item.name)}</span></div>`; }).join('')
      : '<div class="fv-empty">Supported file formats are temporarily unavailable.</div>';
  } catch (error) {
    console.error('[Flowva homepage] file types:', error);
    target.innerHTML = '<div class="fv-empty">Supported file formats are temporarily unavailable.</div>';
  }
}
async function loadHome() {
  const products = $('#fv-products');
  const newest = $('#fv-new-products');
  const categories = $('#fv-categories');
  products.innerHTML = '<div class="fv-loading">Loading published assets…</div>';
  newest.innerHTML = '<div class="fv-loading">Loading the newest published assets…</div>';
  categories.innerHTML = '<div class="fv-loading">Loading categories…</div>';
  try {
    const result = await api.homepage.get();
    const payload = result.data?.data || result.data;
    if (!result.ok || !payload) throw new Error(result.error || 'Homepage data unavailable');
    homeData = payload;
    currentProducts = Array.isArray(homeData.products) ? homeData.products : [];
    const featured = [...currentProducts].sort((a,b) => (Number(b.salesCount)||0)-(Number(a.salesCount)||0) || (Number(b.rating)||0)-(Number(a.rating)||0));
    renderProducts(featured);
    renderProducts(currentProducts.slice(0,8),'#fv-new-products');
    renderHeroPreview(featured);
    renderCategories(homeData.categories || []);
    renderStats(homeData.stats || {});
  } catch (error) {
    console.error('[Flowva homepage] marketplace data:', error);
    products.innerHTML = '<div class="fv-empty">We couldn’t load marketplace assets right now. Please try again.</div>';
    newest.innerHTML = '<div class="fv-empty">New creator uploads will appear here when available.</div>';
    categories.innerHTML = '<div class="fv-empty">Marketplace categories are temporarily unavailable.</div>';
  }
}
async function search(query,category='') {
  const term = query.trim();
  if (!term && !category) return loadHome();
  $('#fv-products').innerHTML = '<div class="fv-loading">Searching published assets…</div>';
  const result = await api.homepage.search(term,{limit:24,...(category?{category}:{})});
  const products = result.ok ? (result.data?.products || []) : [];
  renderProducts(products);
  $('#fv-products-title').textContent = category === 'animations' ? '2D Animations' : category === 'whiteboard' ? 'Whiteboard Videos' : category === 'templates' ? 'Templates' : 'Search results';
  $('#fv-view-all').href = '/marketplace.html?q='+encodeURIComponent(term);
  $('#featured').scrollIntoView({behavior:'smooth',block:'start'});
}
document.addEventListener('DOMContentLoaded', async () => {
  await api.restoreSession();
  $('#fv-search').addEventListener('submit', event => {
    event.preventDefault();
    search($('#fv-query').value,$('#fv-search-type').value);
  });
  document.querySelectorAll('[data-search]').forEach(button => button.addEventListener('click', () => {
    $('#fv-query').value = button.dataset.search;
    search(button.dataset.search);
  }));
  $('#fv-ai').addEventListener('click', () => openDelva($('#fv-ai')));
  $('#fv-ai-hero').addEventListener('click', () => openDelva($('#fv-ai-hero')));
  const openCanvas = () => { if (!signedIn()) { window.location.href='/signup.html?next=flowvacanvas'; return; } window.location.href='https://city-boy1.github.io/flowva-editor/'; };
  $('#fv-canvas').addEventListener('click',openCanvas);
  $('#fv-studio-open')?.addEventListener('click',event=>{event.preventDefault();openCanvas();});
  $('#fv-signup').addEventListener('click', () => { window.location.href=signedIn()?'/dashboard.html':'/signup.html'; });
  $('#fv-login').addEventListener('click', () => { window.location.href='/login.html'; });
  const menuButton = $('#fv-menu');
  const mobileNav = $('#fv-mobile-nav');
  menuButton.addEventListener('click', () => {
    const isOpen = mobileNav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  });
  mobileNav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    mobileNav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open menu');
  }));
  $('#fv-filter-row').addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    document.querySelectorAll('#fv-filter-row [data-filter]').forEach(item => item.classList.toggle('active',item===button));
    const filter = button.dataset.filter.toLowerCase();
    if (filter === 'all') {
      $('#fv-products-title').textContent = 'Featured Templates';
      currentProducts = homeData?.products || [];
      renderProducts(currentProducts);
    } else {
      $('#fv-products-title').textContent = filter === 'animations' ? '2D Animations' : filter === 'whiteboard' ? 'Whiteboard Videos' : 'Templates';
      search($('#fv-query').value,filter);
    }
  });
  $('#fv-file-filter').addEventListener('click', async event => {
    const button = event.target.closest('[data-file-category]');
    if (!button) return;
    document.querySelectorAll('#fv-file-filter [data-file-category]').forEach(item => item.classList.toggle('active',item===button));
    await loadFileTypes(button.dataset.fileCategory);
  });
  const priceInput = $('#fv-sale-price');
  const saleType = $('#fv-sale-type');
  const earnings = $('#fv-earnings');
  const updateEarnings = () => { const amount = Math.max(0,Number(priceInput.value)||0); earnings.textContent = money(amount*Number(saleType.value),'GHS'); };
  priceInput.addEventListener('input',updateEarnings);
  saleType.addEventListener('change',updateEarnings);
  updateEarnings();
  loadHome();
  loadFileTypes('All');
});
