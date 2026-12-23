// The staff page (src/components/staff/StaffPanel.jsx): a conversation with Claude about
// a change to the site's wording. A person types what should change and may paste, drop
// or attach screenshots; Claude answers with where the change is, the old and new words
// and a preview; a confirm opens the pull request, and "Publish to dev" sends it to dev
// once its checks have passed.
//
// Who answers depends on how the page was built:
//   - with a backend address (PUBLIC_STAFF_API, printed as data-api): `backendAt` sends
//     each request there. On a developer's PC that is backend/staff_local.py, which tries
//     the change for real on a copy of the site;
//   - with none: `demo` answers with examples, and the page says it is a demo.
// With the Microsoft tenant and app ids as well (data-tenant, data-client), the person
// signs in with Microsoft first (staffSignIn.js) and every request carries that sign-in;
// the backend says who they are, or that they are not on the staff list.
// Either way this script never decides what may be published: it shows the answer it is
// given. Every answer is written with textContent into blocks copied from the page's
// <template>s, so no answer can put markup on the page.

import { isGuid, signInWith } from './staffSignIn.js'

const STEP_MS = 700
const MB = 1024 * 1024
// The same three kinds the backend accepts. It checks the file itself, not this label.
const PICTURE_TYPES = ['image/png', 'image/jpeg', 'image/webp']
// A change card lists this many places; the rest are counted in one line under them.
const MAX_SHOWN = 6

const wait = (ms) => new Promise((done) => setTimeout(done, ms))

// --- The demo: example answers, nothing sent anywhere ------------------------------------

const QUOTED = /["“”]([^"“”]{1,200})["“”]/g
const PAGES = ['Home', 'Locations', 'FAQ', 'About', 'Contact', 'Size Guide', 'Privacy Policy', 'Terms of Use', 'Pay bill']
// The demo treats a request about how the site looks as one the page cannot make.
const DESIGN_WORDS = /\b(layout|design|photo|colou?r|logo|button|menu|font|new page)\b/i
// Said when the demo cannot work out a request. It never answers with something the
// person did not ask for: Claude is not connected, so it says so.
const NOT_READ =
  'Demo only: Claude is not connected yet, so this request was not read. To try the screens, write the change as: change "old words" to "new words".'
const PICTURE_NOT_READ = ' Your screenshot was not read either.'

// The demo's answer: the words quoted in the request, when it quotes two ("old" to
// "new") or adjusts the change still open with one. Anything else it cannot read.
function exampleChange(words, open) {
  const quoted = [...words.matchAll(QUOTED)].map((match) => match[1])
  const page = PAGES.find((name) => words.toLowerCase().includes(name.toLowerCase()))
  const made = (where, before, after) => ({ summary: `Example: “${before}” becomes “${after}”.`, items: [{ where, before, after, lead: '… ', tail: ' …' }] })
  if (quoted.length >= 2) return made(page ? `${page} page` : 'The wording you quoted', quoted[0], quoted[1])
  if (quoted.length === 1 && open) return made(open.items[0].where, open.items[0].before, quoted[0])
  return null
}

async function steps(list, onStep) {
  for (const step of list) {
    await wait(STEP_MS)
    onStep(step)
  }
}

const demo = {
  person: 'Demo Staff',
  async propose(words, pictures, open, onStep) {
    onStep(pictures ? 'Looking at your screenshot...' : 'Reading the site...')
    await steps(['Finding the place...', 'Writing the change...', 'Making the preview...'], onStep)
    await wait(STEP_MS)
    if (DESIGN_WORDS.test(words)) return { blocked: ['It adds, removes or moves something on the page, not only words, on /.'] }
    const change = exampleChange(words, open)
    return change ? { change } : { note: NOT_READ + (pictures ? PICTURE_NOT_READ : '') }
  },
  async openPullRequest(change, onStep) {
    await steps(['Pull request opened', 'All 6 checks passed'], onStep)
    return { ready: true }
  },
  publish: (change, onStep) => steps(['Live on dev.greens-storage.pages.dev'], onStep),
}

// --- A real backend --------------------------------------------------------------------

const KIND_NOTES = {
  label: 'a label a screen reader says or a tooltip shows',
  search: 'the description search engines and link previews show',
  link: 'the address of an email or phone link',
  data: 'details the page carries for search engines',
}
const pageName = (route) => (route === '/' ? 'Home page' : `${route.split('/').filter(Boolean).at(-1).replace(/-/g, ' ').replace(/^./, (letter) => letter.toUpperCase())} page`)

function whereOf(change) {
  const first = `${pageName(change.pages[0])} (${change.pages[0]})`
  const where = change.pages.length > 1 ? `${change.pages.length} pages. The first is the ${first}` : first
  return KIND_NOTES[change.kind] ? `${where}: ${KIND_NOTES[change.kind]}` : where
}

// The backend's answer, in the shape the page draws: words on the page first.
function shaped(answer, base) {
  if (answer.kind === 'note') return { note: answer.note }
  if (answer.kind === 'blocked') return { blocked: answer.problems }
  const pictures = new Map(answer.pictures.map((picture) => [picture.change, { before: base + picture.before, after: base + picture.after }]))
  const numbered = answer.changes.map((change, index) => ({ ...change, index }))
  const ordered = [...numbered.filter((change) => change.kind === 'text'), ...numbered.filter((change) => change.kind !== 'text')]
  const items = ordered.slice(0, MAX_SHOWN).map((change) => ({ where: whereOf(change), before: change.before, after: change.after, lead: '', tail: '', pictures: pictures.get(change.index) }))
  return { change: { id: answer.id, summary: answer.summary, items, more: Math.max(0, ordered.length - MAX_SHOWN) } }
}

// The sign-in ran out (or was never there) while the person was working.
class SignedOut extends Error {}

// What the backend's /staff/me answer means, when it is not a yes (backend/staff_auth.py).
const SIGN_IN_PROBLEMS = {
  401: 'Please sign in again.',
  403: 'This Microsoft account is not on the staff list. If you should have access, ask to be added.',
  503: 'Staff sign-in is not set up yet.',
}
const UNREACHABLE = 'The staff service could not be reached. Please try again in a minute.'
const SIGNED_OUT = 'Your sign-in ran out, so nothing was changed. Please sign in again.'

// `signIn`: the Microsoft sign-in (staffSignIn.js), or null when the page has none.
function backendAt(base, signIn) {
  const signedIn = () => {
    const token = signIn?.token() ?? ''
    if (signIn && !token) throw new SignedOut()
    return token ? { Authorization: `Bearer ${token}` } : {}
  }
  const post = async (path, body) => {
    const headers = { 'Content-Type': 'application/json', ...signedIn() }
    const response = await fetch(base + path, { method: 'POST', headers, body: JSON.stringify(body ?? {}) })
    if (response.status === 401 && signIn) {
      signIn.forget()
      throw new SignedOut()
    }
    if (!response.ok) throw new Error(`the backend answered ${response.status}`)
    return response.json()
  }
  return {
    // Who is signed in: { name, daily }, or { problem } with a sentence to show.
    async whoIsIn() {
      const response = await fetch(`${base}/staff/me`, { headers: signedIn() }).catch(() => null)
      if (response?.ok) return response.json()
      signIn.forget()
      return { problem: SIGN_IN_PROBLEMS[response?.status] ?? UNREACHABLE }
    },
    person: 'Local test',
    banner: 'Local test: each change is tried for real on a copy of the site on this PC. Claude and GitHub are not connected yet, so a stand-in makes the edit and nothing is published.',
    async propose(words, pictures, open, onStep) {
      onStep('Trying the change on a copy of the site. This takes about 15 seconds...')
      const answer = shaped(await post('/staff/requests', { words }), base)
      return pictures ? { ...answer, also: 'Your screenshot was not sent: the stand-in cannot read pictures. Claude will.' } : answer
    },
    async openPullRequest(change) {
      const answer = await post(`/staff/requests/${change.id}/pull-request`)
      return { ready: false, note: answer.note }
    },
    publish: async () => {},
  }
}

// --- The page --------------------------------------------------------------------------

// The Microsoft sign-in the page was built with, or null for none.
function microsoftSignIn(root) {
  const { api, tenant = '', client = '' } = root.dataset
  if (!api || !isGuid(tenant) || !isGuid(client)) return null
  return signInWith({ tenant, client, redirect: `${location.origin}/staff/` })
}

function start(root) {
  const find = (name) => root.querySelector(`[data-staff-${name}]`)
  const signIn = microsoftSignIn(root)
  const api = root.dataset.api ? backendAt(root.dataset.api.replace(/\/$/, ''), signIn) : demo
  let person = api.person
  const thread = find('thread')
  const form = find('form')
  const box = form.elements.request
  const error = find('error')
  const maxShots = Number(root.dataset.shots)
  const maxBytes = Number(root.dataset.shotBytes)
  let left = Number(root.dataset.daily)
  let shots = [] // screenshots waiting in the box: { file, url, name }
  let open = null // the change Claude proposed that is not yet confirmed: { change, card }
  let busy = false

  const copy = (name) => root.querySelector(`[data-staff-tpl="${name}"]`).content.firstElementChild.cloneNode(true)
  const write = (node, name, text) => (node.querySelector(`[data-${name}]`).textContent = text)
  const reveal = (node, name, shown = true) => (node.querySelector(`[data-${name}]`).hidden = !shown)

  function show(name) {
    for (const view of root.querySelectorAll('[data-staff-view]')) view.hidden = view.dataset.staffView !== name
    root.querySelector(`[data-staff-view="${name}"] h2`).focus()
  }

  // The end of the conversation, where the newest line and the buttons to press are. Called
  // after something is shown there: called before, new buttons sat below the edge, cut off.
  const showEnd = () => (thread.scrollTop = thread.scrollHeight)

  function post(node) {
    thread.append(node)
    showEnd()
    return node
  }

  function say(text) {
    const note = copy('note')
    write(note, 'text', text)
    return post(note)
  }

  // Fills a list with one copy of a sample row per item; `draw` writes the item into it.
  function rows(list, sample, items, draw) {
    list.replaceChildren(
      ...items.map((item) => {
        const row = sample.cloneNode(true)
        draw(row, item)
        return row
      }),
    )
  }

  function drawLeft() {
    find('left').textContent = left > 0 ? `${left} ${left === 1 ? 'request' : 'requests'} left today` : 'No requests left today'
    form.querySelector('[type="submit"]').disabled = busy || left <= 0
  }

  // What is wrong, under the box. `field`: it is about the words typed, so the cursor goes back there.
  function refuse(message, field = false) {
    error.textContent = message
    error.hidden = !message
    box.toggleAttribute('aria-invalid', field && Boolean(message))
    if (field && message) box.focus()
  }

  // --- Screenshots -----------------------------------------------------------------

  function picture(shot, removable) {
    const item = copy('shot')
    const image = item.querySelector('img')
    image.src = shot.url
    image.alt = `Screenshot: ${shot.name}`
    const remove = item.querySelector('[data-remove]')
    if (!removable) {
      remove.remove()
      return item
    }
    remove.setAttribute('aria-label', `Remove ${shot.name}`)
    remove.addEventListener('click', () => {
      URL.revokeObjectURL(shot.url)
      shots = shots.filter((other) => other !== shot)
      drawTray()
    })
    return item
  }

  function drawTray() {
    find('tray').replaceChildren(...shots.map((shot) => picture(shot, true)))
  }

  function addPictures(list) {
    const picked = [...list]
    if (!picked.length) return
    const pictures = picked.filter((file) => PICTURE_TYPES.includes(file.type))
    const good = pictures.filter((file) => file.size > 0 && file.size <= maxBytes)
    const room = maxShots - shots.length
    let problem = ''
    if (pictures.length < picked.length) problem = 'A picture must be a PNG, JPEG or WebP image.'
    else if (good.length < pictures.length) problem = `A picture must be ${maxBytes / MB} MB or smaller.`
    else if (good.length > room) problem = `That is ${shots.length + good.length} pictures. Add ${maxShots} or fewer to one request.`
    shots = [...shots, ...good.slice(0, room).map((file) => ({ file, url: URL.createObjectURL(file), name: file.name }))]
    drawTray()
    refuse(problem)
  }

  // --- A change Claude proposes ------------------------------------------------------

  // Ends a change without publishing it: its buttons go and a line says why.
  function close(card, why) {
    for (const part of ['actions', 'publish', 'published']) reveal(card, part, false)
    write(card, 'closed', why)
    reveal(card, 'closed')
  }

  // One side of a preview: the picture of the real page when there is one, else the words.
  function preview(row, item, side) {
    if (item.pictures) {
      const image = row.querySelector('[data-preview-picture]')
      image.src = item.pictures[side]
      image.alt = `The page ${side} the change, with the changed words outlined`
      image.hidden = false
      reveal(row, 'preview-text', false)
    } else {
      write(row, 'lead', item.lead)
      write(row, 'words', item[side])
      write(row, 'tail', item.tail)
    }
    for (const button of row.querySelectorAll('[data-show]')) button.setAttribute('aria-pressed', String(button.dataset.show === side))
  }

  function drawItem(row, item) {
    for (const part of ['where', 'before', 'after']) write(row, part, item[part])
    preview(row, item, 'after')
    for (const button of row.querySelectorAll('[data-show]')) button.addEventListener('click', () => preview(row, item, button.dataset.show))
  }

  function changeCard(change) {
    const card = copy('change')
    const items = card.querySelector('[data-items]')
    const progress = card.querySelector('[data-progress]')
    const step = progress.querySelector('[data-row]')
    const done = []
    // Adds a finished step to the card's list, under the change.
    const tick = (text) => {
      done.push(text)
      progress.hidden = false
      rows(progress, step, done, (row, each) => write(row, 'text', each))
      showEnd()
    }
    // Runs a step that talks to the backend; a failure closes the card with a plain line.
    const attempt = async (work) => {
      try {
        return await work()
      } catch (problem) {
        if (problem instanceof SignedOut) {
          close(card, SIGNED_OUT)
          signedOut()
        } else close(card, 'Something went wrong, and nothing was published. Please try again.')
        return null
      }
    }

    write(card, 'summary', change.summary)
    rows(items, items.querySelector('[data-row]'), change.items, drawItem)
    if (change.more) {
      write(card, 'more', `And ${change.more} more ${change.more === 1 ? 'place' : 'places'} where the same words change.`)
      reveal(card, 'more')
    }

    card.querySelector('[data-confirm]').addEventListener('click', async () => {
      open = null
      reveal(card, 'actions', false)
      const answer = await attempt(() => api.openPullRequest(change, tick))
      if (answer?.ready) reveal(card, 'publish')
      else if (answer) close(card, answer.note)
      showEnd()
    })
    card.querySelector('[data-publish-now]').addEventListener('click', async () => {
      reveal(card, 'publish', false)
      if ((await attempt(() => api.publish(change, tick))) !== null) reveal(card, 'published')
      showEnd()
    })
    card.querySelector('[data-discard]').addEventListener('click', () => {
      open = null
      close(card, 'Discarded. Nothing was changed.')
    })
    card.querySelector('[data-close-request]').addEventListener('click', () => close(card, 'Closed without publishing. Dev is unchanged.'))
    card.querySelector('[data-undo]').addEventListener('click', () => {
      close(card, 'Undone.')
      say('The change was undone. Dev is back to how it was.')
    })
    return card
  }

  // --- Sending a request -------------------------------------------------------------

  function postMine(words, sent) {
    const mine = copy('mine')
    write(mine, 'text', words)
    const list = mine.querySelector('[data-shots]')
    if (sent.length) list.replaceChildren(...sent.map((shot) => picture(shot, false)))
    else list.remove()
    post(mine)
  }

  function postAnswer(answer) {
    if (answer.note) say(answer.note)
    else if (answer.blocked) {
      const blocked = copy('blocked')
      const reasons = blocked.querySelector('[data-reasons]')
      rows(reasons, reasons.querySelector('[data-row]'), answer.blocked, (row, reason) => (row.textContent = reason))
      post(blocked)
    } else open = { change: answer.change, card: post(changeCard(answer.change)) }
    if (answer.also) say(answer.also)
  }

  async function send(words) {
    const earlier = open?.change ?? null
    if (open) close(open.card, 'Replaced by your next request.')
    open = null
    const sent = shots
    shots = []
    drawTray()
    postMine(words, sent)
    left -= 1
    busy = true
    drawLeft()
    const working = say('Reading the site...')
    let answer
    try {
      answer = await api.propose(words, sent.length, earlier, (step) => write(working, 'text', step))
    } catch (problem) {
      // Never leave the person waiting with no way on.
      write(working, 'text', problem instanceof SignedOut ? SIGNED_OUT : 'Something went wrong, and nothing was changed. Please try again.')
      if (problem instanceof SignedOut) signedOut()
      return
    } finally {
      busy = false
      drawLeft()
    }
    working.remove()
    postAnswer(answer)
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    if (busy || left <= 0) return
    const words = box.value.trim()
    if (!words) return refuse('Type the change you need.', true)
    refuse('')
    box.value = ''
    send(words)
  })
  // Enter sends where there is a real keyboard; on a phone it starts a new line.
  box.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || !window.matchMedia('(pointer: fine)').matches) return
    event.preventDefault()
    form.requestSubmit()
  })
  box.addEventListener('paste', (event) => {
    const pasted = [...(event.clipboardData?.files ?? [])]
    if (!pasted.length) return
    event.preventDefault()
    addPictures(pasted)
  })
  form.addEventListener('dragover', (event) => event.preventDefault())
  form.addEventListener('drop', (event) => {
    event.preventDefault()
    addPictures(event.dataTransfer?.files ?? [])
  })
  find('files').addEventListener('change', (event) => {
    addPictures(event.target.files)
    event.target.value = ''
  })

  // --- Signing in ---------------------------------------------------------------------

  // A line under the sign-in button: what is happening, or why the person is not in.
  function signInNote(text) {
    const note = find('signin-note')
    note.textContent = text
    note.hidden = !text
  }

  function openWorkspace() {
    find('person').textContent = person
    drawLeft()
    show('workspace')
  }

  function signedOut() {
    signInNote(SIGNED_OUT)
    find('signin').disabled = false
    show('signin')
  }

  // Back from Microsoft, or a reload while signed in: ask the backend who this is.
  async function enter() {
    if (signIn.returning()) signInNote('Signing you in...')
    let token
    try {
      token = await signIn.resume()
    } catch (problem) {
      return signInNote(problem.message)
    }
    if (!token) return signInNote('')
    const me = await api.whoIsIn()
    if (me.problem) return signInNote(me.problem)
    person = me.name
    left = me.daily
    signInNote('')
    openWorkspace()
  }

  if (api.banner) find('demo').textContent = api.banner
  find('signin').addEventListener('click', (event) => {
    if (!signIn) return openWorkspace()
    const button = event.currentTarget
    button.disabled = true
    signInNote('Taking you to Microsoft...')
    signIn.begin().catch(() => {
      button.disabled = false
      signInNote('The sign-in could not start in this browser. Please try again.')
    })
  })
  // Coming back with the browser's Back button shows the page as it was left: let the button work again.
  window.addEventListener('pageshow', () => (find('signin').disabled = false))
  find('signout').addEventListener('click', () => (signIn ? signIn.end() : show('signin')))
  if (signIn) enter()
}

const root = document.querySelector('[data-staff]')
if (root) start(root)
