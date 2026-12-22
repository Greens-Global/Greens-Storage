import { test } from './site.mjs'
for (const variant of ['plain', 'settled', 'blurred', 'evaluate-scroll'])
  test(`debug ${variant}`, async ({ page }) => {
    await page.addInitScript(() => {
      window.L = []
      const T = performance.now()
      const say = (m) => window.L.push(`${Math.round(performance.now() - T)} ${m}`)
      for (const [o, n] of [[Element.prototype, 'scrollIntoView'], [Element.prototype, 'scrollIntoViewIfNeeded'], [window, 'scrollTo'], [window, 'scrollBy'], [HTMLElement.prototype, 'focus']]) {
        const was = o[n]
        if (was) o[n] = function (...a) { say(`CALL ${n} ${this.nodeName ?? ''} ${JSON.stringify(a)?.slice(0, 80)}`); return was.apply(this, a) }
      }
      let last = ''
      const tick = () => {
        const b = document.querySelector('[data-staff-change] [data-confirm]')
        const t = document.querySelector('[data-staff-thread]')
        const now = `y=${Math.round(scrollY)} docH=${document.documentElement.scrollHeight} thread=${t ? Math.round(t.scrollTop) + '/' + t.scrollHeight + '/' + t.clientHeight : ''} btn=${b?.getClientRects().length ? Math.round(b.getBoundingClientRect().top) : '-'} vv=${Math.round(visualViewport.offsetTop)}/${Math.round(visualViewport.height)} active=${document.activeElement?.nodeName}`
        if (now !== last) say(now)
        last = now
        requestAnimationFrame(tick)
      }
      addEventListener('DOMContentLoaded', tick)
      for (const t of ['pointerdown', 'click']) addEventListener(t, (e) => say(`${t} ${Math.round(e.clientX)},${Math.round(e.clientY)} on ${e.target.nodeName}${Object.keys(e.target.dataset ?? {})} y=${Math.round(scrollY)}`), true)
    })
    await page.goto('/staff/')
    await page.getByRole('button', { name: 'Sign in with Microsoft' }).click()
    await page.getByLabel('What should change?').fill('On the FAQ page, change "office hours" to "phone hours".')
    await page.getByRole('button', { name: 'Send' }).click()
    const button = page.locator('[data-staff-change]').getByRole('button', { name: 'Looks good, open pull request' })
    await button.waitFor()
    await page.evaluate(() => window.L.push('--- button is there'))
    if (variant === 'blurred') await page.evaluate(() => document.activeElement?.blur())
    if (variant === 'settled') { await button.scrollIntoViewIfNeeded(); await page.waitForTimeout(1000) }
    if (variant === 'evaluate-scroll') { await button.evaluate((e) => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(500) }
    await page.evaluate(() => window.L.push('--- click'))
    await button.click({ timeout: 5000 }).catch((e) => console.log('ERR', e.message.slice(0, 300)))
    await page.waitForTimeout(2500)
    const l = await page.evaluate(() => window.L)
    console.log(`DBG ${variant} works=${await page.locator('[data-close-request]').isVisible()}\n` + l.slice(Math.max(0, l.indexOf('--- button is there') - 4)).slice(0, 40).map((x) => 'DBG ' + x).join('\n'))
  })
