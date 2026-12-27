import { createIcons, Search, ShoppingBag, Globe, Box, ArrowLeft, ArrowRight,
  ChevronLeft, ChevronRight, Plus, Minus, Trash2, Check, Menu, X,
  Cog, Settings, Fan, Disc3, CircleDot, MoveVertical, CircleGauge, BatteryCharging,
  CarFront, Maximize, RotateCcw, Scan, Rotate3d,
  ExternalLink } from 'lucide'
import vehicles from './vehicles.json'
import parts from './parts.json'
import assemblies from './assemblies.json'
import { t, nameOf, language } from './translations.js'
import './style.css'
import './explorer.css'

const icons = { Search, ShoppingBag, Globe, Box, ArrowLeft, ArrowRight, ChevronLeft,
  ChevronRight, Plus, Minus, Trash2, Check, Menu, X, Cog,
  Settings, Fan, Disc3, CircleDot, MoveVertical, CircleGauge, BatteryCharging,
  CarFront, Maximize, RotateCcw, Scan, Rotate3d,
  ExternalLink }
const main = document.querySelector('main')
const header = document.querySelector('header')
const cart = new Map()
const filters = { search: '', model: '', type: '', quality: '' }
const currencies = {
  SAR: { rate: 1, digits: 2 },
  USD: { rate: 1 / 3.75, digits: 2 },
  YER: { rate: 140, digits: 0 }
}
let currency = 'SAR'
let vehicle = vehicles[0]
let order
let stopViewer
let visibleCount = 12
let selectedAssembly = ''
let previousRoute = ''
const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`
const arrow = () => icon(language() === 'ar' ? 'arrow-left' : 'arrow-right')
const refreshIcons = () => createIcons({ icons })
const photo = v => `<img src="/cars/${v.id}.webp" alt="${nameOf(v)}">`
function formatPrice(sar) {
  const { rate, digits } = currencies[currency]
  const value = (sar * rate).toLocaleString('en-US', {
    minimumFractionDigits: digits, maximumFractionDigits: digits
  })
  const symbol = t(currency)
  return currency === 'USD' ? symbol + value : value + ' ' + symbol
}

// Keep the original SAR value on every price, including totals and the order snapshot.
const money = sar => sar == null ? t('request') :
  `<bdi data-sar="${sar}">${formatPrice(sar)}</bdi>`

function updateCurrency() {
  main.querySelectorAll('[data-sar]').forEach(price => {
    price.textContent = formatPrice(Number(price.dataset.sar))
  })
}

const total = () => [...cart.keys()].some(p => p.price == null) ? null :
  [...cart].reduce((sum, [p, qty]) => sum + p.price * qty, 0)
const count = () => [...cart.values()].reduce((sum, qty) => sum + qty, 0)
const partById = id => parts.find(p => p.oem === id)
const vehicleById = id => vehicles.find(v => v.id === id)
const partLink = p => `#product/${p.oem}`
const brand = () => `<a class="brand" href="#home"><img src="/logo.webp" alt="Toyota"><span>${t('brand')}<small>${language() === 'ar' ? 'BAZARA’A' : 'TOYOTA YEMEN'}</small></span></a>`
const button = (key, symbol, action, active = false) =>
  `<button type="button" data-action="${action}" aria-label="${t(key)}" title="${t(key)}" aria-pressed="${active}">${icon(symbol)}</button>`

function drawHeader(route) {
  header.innerHTML = `<div class="wrap bar">${brand()}
    <nav>${['home', 'vehicles', 'explore', 'catalog'].map(key =>
      `<a href="#${key}${key === 'explore' ? '/' + vehicle.id : ''}" ${route === key ? 'aria-current="page"' : ''}>${t(key)}</a>`).join('')}</nav>
    <div class="tools">
      <button data-action="language" class="language">${icon('globe')}${language() === 'ar' ? 'English' : 'العربية'}</button>
      <select class="currency" aria-label="${t('currency')}">
        ${Object.keys(currencies).map(code => `<option value="${code}">${code}</option>`).join('')}
      </select>
      <a href="#catalog" data-action="search" aria-label="${t('searchTitle')}">${icon('search')}</a>
      <a class="bag" href="#cart" aria-label="${t('cart')}"><span id="count">${count()}</span>${icon('shopping-bag')}</a>
      <button class="menu" data-action="menu" aria-label="${t('menu')}" aria-expanded="false">${icon('menu')}</button>
    </div></div>`
  const selector = header.querySelector('.currency')
  selector.value = currency
  selector.onchange = () => {
    currency = selector.value
    updateCurrency()
  }
  document.querySelector('footer').innerHTML = `<div class="wrap">${brand()}<span>${t('copyright')}</span>
    <a href="https://www.toyotayemen.com/" target="_blank" rel="noopener">Toyota Yemen ${icon('external-link')}</a></div>`
}

function hero() {
  return `<section class="hero"><div class="wrap showroom">
    <div class="copy">
      <div class="eyebrow">${t('genuine')}</div>
      <h1>${t('headline')}<br><em>${t('dimension')}</em></h1>
      <p>${t('intro')}</p>
      <div class="actions"><a class="primary" href="#explore/${vehicle.id}">${icon('box')}${t('start')}</a>
      <a href="#catalog" class="text-link">${t('browse')}${arrow()}</a></div>
    </div>
    <div class="car-display">
      <a class="hero-car" href="#explore/${vehicle.id}" aria-label="${t('start')} ${nameOf(vehicle)}">
        ${photo(vehicle)}
      </a>
      ${[['front','engine'],['cabin','body'],['wheel','wheels']].map(([position, key]) =>
        `<a class="pin ${position}" data-pin="${key}" href="#explore/${vehicle.id}" aria-label="${t(key)}" title="${t(key)}"></a>`).join('')}
      <div class="carousel" dir="ltr">
        ${button('previous','chevron-left','previous')}
        <span aria-live="polite">${nameOf(vehicle)}</span>
        ${button('next','chevron-right','next')}
      </div>
    </div>
  </div></section>`
}

function chooseVehicle(id) {
  vehicle = vehicleById(id)
  document.querySelector('.hero').outerHTML = hero()
  document.querySelectorAll('[data-car]').forEach(el => el.setAttribute('aria-pressed', el.dataset.car === id))
  header.querySelector('a[href^="#explore"]').href = '#explore/' + id
  refreshIcons()
}

const heading = (key, link, label = 'all') => `<div class="heading"><h2>${t(key)}</h2>
  <a class="text-link" href="#${link}">${t(label)}${arrow()}</a></div>`
const searchInput = () => `<label class="search">${icon('search')}<input type="search" placeholder="${t('search')}" aria-label="${t('search')}"></label>`
function quantityControl(p, primary) {
  const qty = cart.get(p) || 0
  if (!qty) {
    return `<button class="${primary ? 'primary' : 'add'}" data-add="${p.oem}" title="${t('add')}"
      aria-label="${t('add')} – ${nameOf(p)}">
      ${primary ? icon('shopping-bag') + t('add') : icon('plus')}
    </button>`
  }
  return `<div class="qty">
    <button data-add="${p.oem}" aria-label="${t('increase')} – ${nameOf(p)}">${icon('plus')}</button>
    <bdi>${qty}</bdi>
    <button data-decrease="${p.oem}" aria-label="${t('decrease')} – ${nameOf(p)}">${icon('minus')}</button>
  </div>
  <div class="subtotal">${t('subtotal')} <strong>${linePrice(p, qty)}</strong></div>`
}

const linePrice = (p, qty) => money(p.price == null ? null : p.price * qty)

function purchase(p, primary = false) {
  return `<div class="purchase${primary ? ' primary-purchase' : ''}" data-purchase="${p.oem}" aria-live="polite">
    ${quantityControl(p, primary)}
  </div>`
}

function changeQuantity(p, delta) {
  const qty = (cart.get(p) || 0) + delta
  if (qty > 0) cart.set(p, qty)
  else cart.delete(p)
  header.querySelector('#count').textContent = count()
  // A preview and its explorer panel can show the same product at once.
  for (const control of main.querySelectorAll('[data-purchase="' + p.oem + '"]')) {
    const counter = control.querySelector('.qty bdi')
    if (counter && qty > 0) {
      counter.textContent = qty
      control.querySelector('.subtotal strong').innerHTML = linePrice(p, qty)
      continue
    }
    const focused = control.contains(document.activeElement)
    control.innerHTML = quantityControl(p, control.classList.contains('primary-purchase'))
    refreshIcons()
    if (focused) {
      control.querySelector('[data-add]').focus({ preventScroll: true })
    }
  }
}
const productImage = p => `<img src="${p.image}" loading="lazy" alt="${nameOf(p)}">`

function productGrid(list) {
  return `<div class="products">${list.map(p => `<article class="product">
    <a href="${partLink(p)}">${productImage(p)}<h3>${nameOf(p)}</h3><bdi class="code">${p.oem}</bdi></a>
    <div class="price"><strong>${money(p.price)}</strong>${purchase(p)}</div>
  </article>`).join('')}</div>`
}

function home() {
  const featured = ['0415231090', '044650K090', '9091901233', '8713958010'].map(partById)
  main.innerHTML = hero() + `<section class="wrap section cars">
    ${heading('choose','vehicles','allCars')}
    <div class="car-list">${vehicles.map(v => `<button data-car="${v.id}" aria-pressed="${vehicle === v}">
      ${photo(v)}<strong>${nameOf(v)}</strong><small>${v.en}</small></button>`).join('')}</div>
  </section>
  <section class="soft"><div class="wrap section">
    <form id="find">${searchInput()}<button class="primary">${t('searchTitle')}</button></form>
    ${heading('categories','catalog')}
    <div class="categories">${Object.entries(assemblies).map(([id, a]) =>
      `<a href="#catalog/${id}">${icon(a.icon)}${t(id)}</a>`).join('')}</div>
    ${heading('featured','catalog')}${productGrid(featured)}<p class="muted">${t('reference')}</p>
  </div></section>`
  main.querySelector('#find').onsubmit = event => {
    event.preventDefault()
    filters.search = main.querySelector('input').value
    location.hash = '#catalog/search'
  }
}

function vehiclePage() {
  main.innerHTML = `<section class="wrap section"><h1>${t('choose')}</h1>
    <div class="vehicle-grid">${vehicles.map(v => `<article>
      <a href="#explore/${v.id}">${photo(v)}<h2>${nameOf(v)} <bdi>${v.year}</bdi></h2></a>
      <p>${v.en} · <bdi>${v.trim}</bdi> ${v.yearConfirmed ? '' : ' · ' + t('year')}</p>
      <p><bdi>${v.engine}</bdi> · ${t(v.fuel)} · ${v.power} ${t('hp')} · ${v.drive}</p>
      <p>${v.gears} ${t('gears')} · ${t(v.automatic ? 'auto' : 'manual')} · ${v.seats} ${t('seats')}</p>
      <div class="actions"><a class="primary" href="#explore/${v.id}">${icon('box')}${t('start')}</a>
      <a class="text-link" href="${v.source}" target="_blank" rel="noopener">${t('source')}${icon('external-link')}</a></div>
    </article>`).join('')}</div></section>`
}

function options(items, key) {
  return `<option value="">${t(key)}</option>` + items.map(id =>
    `<option value="${id}">${vehicleById(id) ? nameOf(vehicleById(id)) : t(id)}</option>`).join('')
}

function catalog() {
  main.innerHTML = `<section class="wrap section"><h1>${t('genuine')}</h1>
    <div class="filters">${searchInput()}
      <select aria-label="${t('allModels')}">${options(vehicles.map(v => v.id),'allModels')}</select>
      <select aria-label="${t('allTypes')}">${options(Object.keys(assemblies),'allTypes')}</select>
      <select aria-label="${t('quality')}">${options(['genuineOEM', 'aftermarket'], 'allQuality')}</select>
      <button data-action="clear">${t('clear')}</button>
    </div><p class="muted">${t('reference')} ${t('confirm')}</p><div id="results"></div></section>`
  const fields = main.querySelectorAll('input, select')
  const keys = ['search', 'model', 'type', 'quality']
  fields.forEach((field, i) => {
    field.value = filters[keys[i]]
    field.oninput = () => {
      filters[keys[i]] = field.value
      visibleCount = 12
      showResults()
    }
  })
  showResults()
}

function showResults() {
  const query = filters.search.toLowerCase().trim().replaceAll('-', '')
  const list = parts.filter(p => (!filters.model || p.fitment[filters.model]) &&
    (!filters.type || p.assembly === filters.type) &&
    (!filters.quality || (p.quality ?? 'genuineOEM') === filters.quality) &&
    [p.en, p.ar, p.oem].some(value => value.toLowerCase().includes(query)))
  main.querySelector('#results').innerHTML = list.length ?
    productGrid(list.slice(0, visibleCount)) + (list.length > visibleCount ?
      `<button class="outline more" data-action="more">${t('more')}</button>` : '') :
    `<p class="empty">${t(filters.quality === 'aftermarket' && !parts.some(p => p.quality === 'aftermarket')
      ? 'noAftermarket' : 'noResults')}</p>`
  refreshIcons()
}

function details(p) {
  main.innerHTML = `<section class="wrap section">
    <button class="text-link" data-action="back">${icon(language() === 'ar' ? 'arrow-right' : 'arrow-left')}${t('back')}</button>
    <div class="detail"><div>${productImage(p)}</div><article>
      <div class="eyebrow">${t(p.assembly)}</div><h1>${nameOf(p)}</h1>
      <p>${t(p.quality === 'aftermarket' ? 'aftermarketDescription' : 'description')} ${t(p.assembly)}.</p>
      <p>${t('oem')} <bdi class="code">${p.oem}</bdi></p>
      <h2>${money(p.price)}</h2><p class="muted">${t('reference')}</p>
      ${purchase(p, true)}
      <h3>${t('fit')}</h3>
      ${Object.entries(p.fitment).map(([id, years]) =>
        `<p>${nameOf(vehicleById(id))} · <bdi>${years.join(', ')}</bdi></p>`).join('')}
      <p class="muted">${t('confirm')}</p>
      <a class="text-link" href="${p.source}" target="_blank" rel="noopener">${t('source')}${icon('external-link')}</a>
      <small>${t('date')} ${p.accessed}</small>
    </article></div></section>`
}

function cartPage(checkout) {
  main.innerHTML = `<section class="wrap section"><h1>${t(checkout ? 'checkout' : 'cart')}</h1>
    <div class="checkout">
      ${checkout ? `<form id="checkout">${['name','phone','city','address'].map(key =>
        `<label>${t(key)}<input required name="${key}" ${key === 'phone' ? 'type="tel" pattern="[+0-9 ]{7,20}"' : 'pattern=".*\\S.*"'}></label>`).join('')}
        <button class="primary">${t('submit')}${arrow()}</button></form>` :
        `<div>${[...cart].map(([p, qty]) => `<article class="line" data-item="${p.oem}">
          <a href="${partLink(p)}">${productImage(p)}</a>
          <div><a href="${partLink(p)}"><h3>${nameOf(p)}</h3></a><bdi class="code">${p.oem}</bdi></div>
          <div class="qty">${button('decrease','minus','minus')}${qty}${button('increase','plus','plus')}</div>
          <strong>${linePrice(p, qty)}</strong>${button('remove','trash-2','remove')}</article>`).join('')}</div>`}
      <aside><h3>${t('count')} · ${count()}</h3><p>${t('total')}</p><h2>${money(total())}</h2>
      <p class="muted">${t('reference')}</p><p>${t('demo')}</p>
      ${checkout ? '' : `<a class="primary" href="#checkout">${t('checkout')}${arrow()}</a>`}</aside>
    </div></section>`
  if (checkout) main.querySelector('form').onsubmit = event => {
    event.preventDefault()
    order = { id: Date.now().toString().slice(-6), total: total(), count: count() }
    cart.clear()
    location.hash = '#confirmation'
  }
}

function message(key) {
  main.innerHTML = `<section class="wrap empty">${icon(order && key === 'success' ? 'check' : 'shopping-bag')}
    <h1>${t(key)}</h1>${key === 'success' ? `<p>${t('order')} <bdi>#${order.id}</bdi></p>
    <p>${t('count')} · ${order.count} &nbsp; ${t('total')} · ${money(order.total)}</p>
    <p>${t('demo')}</p>` : ''}
    <a class="primary" href="#catalog">${t('browse')}${arrow()}</a></section>`
}

function assemblyPanel(id) {
  selectedAssembly = id
  const panel = main.querySelector('#related')
  const back = language() === 'ar' ? 'chevron-right' : 'chevron-left'
  if (!id) {
    panel.innerHTML = `<h2>${t('assemblies')}</h2>
      <div class="systems">${Object.entries(assemblies).map(([key, item]) =>
        `<button data-system="${key}">${icon(item.icon)}${t(key)}
          ${icon(language() === 'ar' ? 'chevron-left' : 'chevron-right')}</button>`).join('')}</div>`
  } else {
    const category = parts.filter(p => p.assembly === id)
    const matches = category.filter(p => p.fitment[vehicle.id])
    // A family match still needs VIN confirmation. Show other families only as labeled examples.
    const list = matches.length ? matches : category
    panel.innerHTML = `<button class="panel-back" data-system="">${icon(back)}${t('assemblies')}</button>
      <h2>${t(id)}</h2><p class="muted">${matches.length ? t('fitUnknown') : t('otherYears')}</p>
      <div class="related-list">${list.map(p => `<article class="related">
        <a href="${partLink(p)}">${productImage(p)}
          <div><h3>${nameOf(p)}</h3><small>${language() === 'ar' ? p.en : p.ar}</small>
          <bdi class="code">${p.oem}</bdi></div></a>
        <button class="enlarge" data-preview="${p.oem}" aria-label="${t('enlarge')} – ${nameOf(p)}">${icon('scan')}</button>
        ${p.fitment[vehicle.id] ? `<span class="fit-years">${nameOf(vehicle)} · <bdi>${p.fitment[vehicle.id].join(', ')}</bdi></span>` : ''}
        <div class="part-price"><strong>${money(p.price)}</strong>${purchase(p)}</div>
      </article>`).join('')}</div>
      <a class="text-link" href="#catalog/${id}">${t('all')}${arrow()}</a>`
  }
  panel.scrollTop = 0
  refreshIcons()
}

function previewPart(part) {
  const dialog = main.querySelector('.part-dialog')
  dialog.innerHTML = `<header><h3>${t(part.assembly)}</h3>
      <button aria-label="${t('close')}">${icon('x')}</button></header>
    ${productImage(part)}
    <a href="${partLink(part)}"><h2>${nameOf(part)}</h2></a>
    <bdi class="code">${part.oem}</bdi><p class="muted">${t('confirm')}</p>
    <div class="part-price"><strong>${money(part.price)}</strong>
      ${purchase(part, true)}
    </div>`
  refreshIcons()
  dialog.onclick = event => {
    if (event.target.closest('header button, a')) dialog.close()
  }
  dialog.showModal()
}

function explorer() {
  main.innerHTML = `<section class="wrap section explorer">
    <div class="heading"><div>
      <h1>${nameOf(vehicle)} <bdi>${vehicle.year}</bdi></h1>
      <p class="muted"><bdi>${vehicle.trim}</bdi> · <bdi>${vehicle.engine}</bdi> · ${t(vehicle.fuel)}
        ${vehicle.yearConfirmed ? '': ' · ' + t('year')}</p>
    </div><a href="#vehicles" class="text-link">${t('choose')}${arrow()}</a></div>
    <div class="workspace">
      <div class="viewer">
        <div class="studio">
          <div class="stage" tabindex="0" role="group" aria-label="${t('angles')}">
            <div class="frame"><img alt="${nameOf(vehicle)}" draggable="false"><div class="markers"></div></div>
          </div>
          <div class="toolbar">
            <span class="photo-label">${icon('rotate-3d')}<span>${t('photoView')}</span></span>
            <div class="controls">
              ${button('zoomIn','plus','zoomIn')}${button('zoomOut','minus','zoomOut')}
              ${button('reset','rotate-ccw','reset')}${button('full','maximize','full')}
            </div>
          </div>
          <div class="spin-controls" dir="ltr">
            ${button('leftView','chevron-left','left')}
            <span role="status">${t('loading')}</span>
            ${button('rightView','chevron-right','right')}
          </div>
        </div>
        <div class="angles" role="group" aria-label="${t('angles')}"></div>
      </div>
      <aside id="related"></aside>
      <dialog class="part-dialog" aria-label="${t('product')}"></dialog>
    </div>
    <p class="muted">${t('reference')} ${t('confirm')}</p>
  </section>`
  const workspace = main.querySelector('.workspace')
  import('./viewer.js').then(({ mount }) => {
    if (workspace.isConnected) stopViewer = mount(workspace, vehicle, selectedAssembly, assemblyPanel)
  })
}

function render() {
  stopViewer?.()
  stopViewer = null
  const [route, id] = location.hash.slice(1).split('/')
  if (route === 'explore') vehicle = vehicleById(id) || vehicle
  if (route === 'product' && previousRoute !== 'product') {
    history.replaceState({ back: previousRoute }, '')
  }
  previousRoute = route
  drawHeader(route || 'home')
  if (route === 'vehicles') vehiclePage()
  else if (route === 'explore') explorer()
  else if (route === 'catalog') {
    if (id && assemblies[id]) filters.type = id
    catalog()
  }
  else if (route === 'product' && partById(id)) details(partById(id))
  else if (route === 'cart' || route === 'checkout') {
    if (cart.size) cartPage(route === 'checkout')
    else message('empty')
  } else if (route === 'confirmation' && order) message('success')
  else home()
  refreshIcons()
  window.scrollTo(0, 0)
}

function resetFilters() {
  Object.assign(filters, {type: '', search: '', model: '', quality: ''})
  visibleCount = 12
}

document.addEventListener('click', event => {
  const target = event.target.closest('button, a')
  if (!target) return
  const {action, add, decrease, car} = target.dataset
  if (car) chooseVehicle(car)
  if (target.dataset.preview) previewPart(partById(target.dataset.preview))
  if (add || decrease) changeQuantity(partById(add || decrease), add ? 1 : -1)
  if (target.matches('a[href^="#catalog"]')) {
    resetFilters()
    filters.type = target.hash.split('/')[1] || ''
    if (location.hash === target.hash) render()
  }
  if (target.matches('a[href^="#explore"]')) {
    selectedAssembly = target.dataset.pin || ''
    if (location.hash === target.hash) render()
  }
  if (action === 'search') requestAnimationFrame(() => main.querySelector('input')?.focus())
  if (action === 'menu') target.setAttribute('aria-expanded', header.classList.toggle('open'))
  else if (header.classList.contains('open')) {
    header.classList.remove('open')
    header.querySelector('.menu').setAttribute('aria-expanded', 'false')
  }
  if (action === 'language') {
    document.documentElement.lang = language() === 'ar' ? 'en' : 'ar'
    document.documentElement.dir = language() === 'ar' ? 'rtl' : 'ltr'
    document.title = t('brand') + ' | ' + t('genuine')
    render()
  }
  if (action === 'previous' || action === 'next') {
    const index = vehicles.indexOf(vehicle) + (action === 'next' ? 1 : -1)
    chooseVehicle(vehicles[(index + vehicles.length) % vehicles.length].id)
  }
  if (action === 'back') {
    if (history.state?.back) history.back()
    else location.hash = '#catalog'
  }
  if (action === 'clear') {
    resetFilters()
    catalog()
    refreshIcons()
  }
  if (action === 'more') {
    visibleCount += 12
    showResults()
  }
  if (['minus','plus','remove'].includes(action)) {
    const p = partById(target.closest('[data-item]').dataset.item)
    changeQuantity(p, action === 'remove' ? -cart.get(p) : action === 'plus' ? 1 : -1)
    render()
  }
})

window.addEventListener('hashchange', render)
render()
