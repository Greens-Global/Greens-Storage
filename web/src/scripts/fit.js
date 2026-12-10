// "Find a space that fits" on the RV and boat page (src/components/types/FitFinder.jsx).
// The page already shows every yard's answer for a 30 ft vehicle; this rewrites the list
// when the visitor picks a kind of vehicle or types a length. The yards' price lists are
// printed on the form: spaces as [length, rate, covered rate], garages as [length, rate, width].

const money = (n) => `$${Number(n).toLocaleString('en-US')}`

// The cheapest row long enough, by the price that `at` picks out of it.
function cheapest(rows, length, at) {
  return rows.filter((r) => r[0] >= length && r[at] != null).sort((a, b) => a[at] - b[at] || a[0] - b[0])[0] ?? null
}

function sentence(yard, length) {
  const open = cheapest(yard.spaces, length, 1)
  const covered = cheapest(yard.spaces, length, 2)
  const garage = cheapest(yard.garages, length, 1)
  const parts = []
  if (open) parts.push(`A ${open[0]} ft open space, from ${money(open[1])} a month.`)
  if (covered) parts.push(`Covered, from ${money(covered[2])}.`)
  if (garage) parts.push(`An enclosed ${garage[2]}×${garage[0]} garage, from ${money(garage[1])}.`)
  return parts.join(' ')
}

function render(form, length) {
  const yards = JSON.parse(form.dataset.yards)
  const list = document.querySelector('[data-fit-results]')
  const title = document.querySelector('[data-fit-title]')
  // Yards with a space that fits come first; the rest say how long their longest is.
  const rows = yards.map((yard) => ({ yard, answer: sentence(yard, length) }))
  rows.sort((a, b) => Boolean(b.answer) - Boolean(a.answer))
  title.textContent = `Spaces for a ${length} ft vehicle`
  list.replaceChildren(
    ...rows.map(({ yard, answer }) => {
      const item = list.firstElementChild.cloneNode(true)
      const link = item.querySelector('a')
      const text = item.querySelector('p')
      link.href = `${yard.url}#units`
      link.textContent = yard.city
      const longest = Math.max(0, ...yard.spaces.map((s) => s[0]), ...yard.garages.map((g) => g[0]))
      text.textContent = answer || `Nothing this long here. The longest space is ${longest} ft.`
      text.className = answer ? '' : 'text-slate'
      return item
    }),
  )
}

const form = document.querySelector('[data-fit]')
if (form) {
  const min = Number(form.dataset.min)
  const max = Number(form.dataset.max)
  const kind = form.elements.kind
  const input = form.elements.feet
  // A length past the form's range still gets an answer: every yard then says how long
  // its longest space is, rather than the list keeping the answer for the last length.
  const update = () => {
    const length = Math.round(Number(input.value))
    if (Number.isFinite(length) && length >= min && length <= max * 3) render(form, length)
  }
  kind.addEventListener('change', () => {
    input.value = kind.value
    update()
  })
  input.addEventListener('input', update)
  form.addEventListener('submit', (event) => event.preventDefault())
}
