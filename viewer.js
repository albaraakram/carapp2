import views from './views.json'
import { t } from './translations.js'

// Vite resolves URLs here. The browser only fetches images for the chosen car.
const localFrames = import.meta.glob('./spins/*/*', { eager: true, query: '?url', import: 'default' })
const source = 'https://www.toyotayemen.com/wp-content/uploads/'
const angleLabels = ['frontAngle', 'frontView', 'sideView', 'rearView']
const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value))

export function mount(workspace, vehicle, initial, showParts) {
  const view = views[vehicle.id]
  const viewer = workspace.querySelector('.viewer')
  const stage = viewer.querySelector('.stage')
  const frame = stage.querySelector('.frame')
  const photo = frame.querySelector('img')
  const markers = frame.querySelector('.markers')
  const status = workspace.querySelector('[role=status]')
  const angles = viewer.querySelector('.angles')
  const control = key => viewer.querySelector('[data-action="' + key + '"]')
  const start = view.angles[0]
  const direction = view.reverse ? -1 : 1
  viewer.dataset.vehicle = vehicle.id
  const pointers = new Map()
  let current = start
  let stop = false
  let selected = initial
  let scale = 1
  let x = 0
  let y = 0
  let drag = null
  let fallback = false
  let loaded = false

  function url(index) {
    const file = view.path + String(index).padStart(2, '0') + '.' + view.format
    const name = file.split('/').pop()
    return localFrames['./spins/' + vehicle.id + '/' + name] || source + file
  }

  // Only the reference angle has measured hotspots. Other angles remain unobstructed.
  function drawPins() {
    const keys = selected ? [selected] : ['engine', 'body', 'brakes', 'wheels']
    markers.innerHTML = keys.map(key => {
      const [left, top] = view.pins[key]
      return `<button class="hotspot ${top > 50 ? 'below' : ''}" data-system="${key}"
        aria-label="${t(key)}" aria-pressed="${key === selected}"
        style="left:${left}%;top:${top}%"><span>${t(key)}</span></button>`
    }).join('')
  }

  function display() {
    const zoomed = scale > 1
    x = clamp(x, stage.clientWidth * (scale - 1) / 2)
    y = clamp(y, stage.clientHeight * (scale - 1) / 2)
    frame.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
    markers.hidden = !loaded || current !== start || zoomed || !!drag || fallback
    control('zoomIn').disabled = scale >= 2.5
    control('zoomOut').disabled = !zoomed
    stage.classList.toggle('zoomed', zoomed)
    if (loaded) status.textContent = t(zoomed ? 'moveView' : fallback ? 'photoError' : 'dragView')
    for (const btn of angles.children) {
      btn.setAttribute('aria-pressed', Number(btn.dataset.angle) === current)
    }
  }

  // Keep the last complete photo on screen during fast drags or slow downloads.
  const frames = new Map()
  function load(index) {
    if (frames.has(index)) return frames.get(index)
    const image = new Image()
    image.src = url(index)
    const pending = image.decode().then(() => image.src).catch(() => {
      frames.delete(index)
      return null
    })
    frames.set(index, pending)
    return pending
  }

  async function turn(index) {
    if (fallback) return
    current = ((index - 1) % view.frames + view.frames) % view.frames + 1
    const requested = current
    const image = await load(requested)
    if (stop || fallback || current !== requested) return
    if (!image) {
      if (loaded) {
        status.textContent = t('photoError')
        markers.hidden = true
        return
      }
      fallback = true
      photo.src = '/cars/' + vehicle.id + '.webp'
      viewer.classList.add('single')
      viewer.querySelector('.photo-label span').textContent = t('singlePhoto')
    } else {
      photo.src = image
    }
    loaded = true
    frame.classList.add('ready')
    display()
  }

  function reset(index = start) {
    x = y = 0
    scale = 1
    display()
    turn(index)
  }

  function zoom(value) {
    scale = Math.max(1, Math.min(2.5, value))
    display()
  }

  function choose(key) {
    selected = key
    showParts(key)
    drawPins()
    reset()
    if (matchMedia('(max-width: 850px)').matches) {
      const target = key ? workspace.querySelector('#related') : viewer
      target.scrollIntoView({ block: 'start', behavior: 'smooth' })
    }
  }

  function fullscreenChanged() {
    const full = document.fullscreenElement === workspace
    control('full').setAttribute('aria-pressed', full)
    control('full').title = t(full ? 'exit' : 'full')
    control('full').setAttribute('aria-label', control('full').title)
    display()
  }
  document.addEventListener('fullscreenchange', fullscreenChanged)
  if (!document.fullscreenEnabled) control('full').hidden = true
  for (const button of viewer.querySelectorAll('button:not([data-action="full"])')) {
    button.removeAttribute('aria-pressed')
  }

  workspace.onclick = event => {
    const button = event.target.closest('button')
    if (!button) return
    const { system, action, angle } = button.dataset
    if (system !== undefined) {
      choose(system)
      if (event.detail === 0) workspace.querySelector('#related button').focus({ preventScroll: true })
    }
    if (angle) reset(Number(angle))
    if (action === 'reset') reset()
    if (action === 'left') turn(current - direction)
    if (action === 'right') turn(current + direction)
    if (action === 'zoomIn') zoom(scale + .5)
    if (action === 'zoomOut') zoom(scale - .5)
    if (action === 'full') {
      if (document.fullscreenElement) document.exitFullscreen()
      else workspace.requestFullscreen().catch(() => { control('full').hidden = true })
    }
  }

  stage.onkeydown = event => {
    if (event.key === 'ArrowRight') turn(current + direction)
    if (event.key === 'ArrowLeft') turn(current - direction)
    if (event.key === 'Home') reset()
    if (event.key === '+') zoom(scale + .5)
    if (event.key === '-') zoom(scale - .5)
  }
  stage.onwheel = event => {
    event.preventDefault()
    zoom(scale - Math.sign(event.deltaY) * .25)
  }
  stage.ondblclick = event => {
    if (!event.target.closest('button')) zoom(scale > 1 ? 1 : 1.75)
  }

  // Rebase the gesture whenever a finger joins or leaves, avoiding jumps after pinch zoom.
  function gesture() {
    const [a, b] = pointers.values()
    if (!a) return null
    const gap = b ? Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY) : 0
    return { left: a.clientX, top: a.clientY, gap, x, y, scale, current }
  }

  stage.onpointerdown = event => {
    if (event.target.closest('button') || event.button !== 0 || !loaded) return
    stage.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, event)
    drag = gesture()
    stage.classList.add('dragging')
  }
  stage.onpointermove = event => {
    if (!pointers.has(event.pointerId)) return
    pointers.set(event.pointerId, event)
    if (drag.gap) return zoom(drag.scale * gesture().gap / drag.gap)
    const dx = event.clientX - drag.left
    const dy = event.clientY - drag.top
    if (scale > 1) {
      x = drag.x + dx
      y = drag.y + dy
      display()
    } else {
      const steps = Math.round(dx / stage.clientWidth * view.frames * .85)
      turn(drag.current + steps * direction)
    }
  }
  stage.onlostpointercapture = event => {
    pointers.delete(event.pointerId)
    drag = gesture()
    stage.classList.toggle('dragging', !!drag)
    display()
  }

  angles.innerHTML = view.angles.map((index, i) =>
    `<button data-angle="${index}" title="${t(angleLabels[i])}" aria-label="${t(angleLabels[i])}">
      <img src="${url(index)}" alt="" draggable="false"></button>`).join('')
  for (const image of angles.querySelectorAll('img')) {
    image.onerror = () => { image.parentElement.hidden = true }
  }
  showParts(initial)
  drawPins()
  turn(start).then(async () => {
    // Prioritize the first frame and thumbnails, then load neighboring angles in pairs.
    for (let step = 1; step <= Math.ceil(view.frames / 2) && !stop && !fallback; step++) {
      const next = (start - 1 + step) % view.frames + 1
      const previous = (start - 1 - step + view.frames) % view.frames + 1
      await Promise.all([load(next), load(previous)])
    }
  })

  return () => {
    stop = true
    document.removeEventListener('fullscreenchange', fullscreenChanged)
    frames.clear()
  }
}
