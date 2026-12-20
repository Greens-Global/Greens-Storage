import { button, card, control, cx, fieldError, panelLime, wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

// The staff page: sign in, then a conversation with Claude about a change to the site's
// wording. A person types what should change (and may paste screenshots to show the
// place); Claude answers with where the change is, the old and new words and a preview;
// a confirm opens the pull request, and "Publish to dev" sends it to dev once its checks
// have passed. src/scripts/staff.js runs the conversation by copying the <template>
// blocks printed here, so every word and style is on this page.
// What may be published is decided by the backend (backend/staff_rules.py) and by the
// comparison of the built pages (tools/staff/pagesDiff.mjs), never here.

const HEADING = 'text-h-sm outline-none'
const TEXT = 'max-w-[62ch] text-[16px] text-slate'
const NOTE = 'text-[13.5px] text-slate'
const ROW = 'flex flex-wrap items-center gap-3'
const LINK = 'font-semibold text-ink underline decoration-line underline-offset-[3px] hover:decoration-lime-deep'
const LIST = 'grid w-full gap-2'
// A small heading inside a message: who is speaking, or what a part of a change is.
const LABEL = 'text-[13.5px] font-semibold text-slate'
// What Claude says: a white card, on the left. What the person says: dark, on the right.
const FROM_CLAUDE = 'grid w-full gap-3 justify-self-start rounded-[14px] border border-line bg-white p-3.5'
const FROM_ME = 'grid max-w-[85%] gap-2 justify-self-end rounded-[14px] bg-ink px-3.5 py-2.5 text-white'
const SHOTS = 'flex flex-wrap gap-2'
// Before / After on a preview: the pressed one is filled.
const TOGGLE = 'rounded-full px-3 py-1 text-[13.5px] font-semibold text-ink aria-pressed:bg-ink aria-pressed:text-white'
const TICKED = 'flex items-start gap-2 [&_svg]:mt-1 [&_svg]:shrink-0 [&_svg]:text-lime-deep'

const CAN_CHANGE = ['Wording anywhere on the site: headings, sentences, labels', 'Fees and other figures in the wording', 'Hours, phone numbers and email addresses', 'FAQ answers and legal pages']
const STEPS = [
  'Say what should change. Paste a screenshot to show the place.',
  'Claude shows where it is, the old words and the new words.',
  'Look at the preview. Ask again to adjust it.',
  'Confirm. A pull request opens and its checks run.',
  'Publish to dev when the checks have passed.',
]

function View({ name, hidden = true, children }) {
  return (
    <section data-staff-view={name} hidden={hidden} className="grid content-start justify-items-start gap-4">
      {children}
    </section>
  )
}

// One thing that changes: where it is, the old and new words, and a preview. The preview
// is a picture of the real page when there is one, else the words alone.
function ChangeRow() {
  return (
    <li className="grid gap-3" data-row>
      <div className="grid gap-1">
        <p className={LABEL}>Where</p>
        <p className="text-[15px] text-ink" data-where></p>
      </div>
      <div className="grid gap-1">
        <p className={LABEL}>What changes</p>
        <p className="grid gap-1.5 text-[15px]">
          <del className="rounded-md bg-[#fdecec] px-1.5 text-[#8a1f1f]" data-before></del>
          <ins className="rounded-md bg-lime-wash px-1.5 text-ink no-underline" data-after></ins>
        </p>
      </div>
      <div className="overflow-hidden rounded-[14px] border border-line" data-preview>
        <p className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper px-3.5 py-2">
          <span className={LABEL}>Preview</span>
          <span className="flex gap-1 rounded-full border border-line bg-white p-0.5">
            <button type="button" className={TOGGLE} aria-pressed="false" data-show="before">
              Before
            </button>
            <button type="button" className={TOGGLE} aria-pressed="true" data-show="after">
              After
            </button>
          </span>
        </p>
        <img alt="" className="block w-full bg-white" data-preview-picture hidden />
        {/* The words around the change, and the changed words marked. */}
        <p className="bg-white p-3.5 text-[16px] text-ink" data-preview-text>
          <span data-lead></span>
          <mark className="rounded-md bg-lime-wash px-1 text-ink" data-words></mark>
          <span data-tail></span>
        </p>
      </div>
    </li>
  )
}

// The blocks the conversation is built from. Each is copied by name (data-staff-tpl).
function Templates({ devUrl }) {
  return (
    <>
      <template data-staff-tpl="mine">
        <div data-staff-msg="mine" className={FROM_ME}>
          <p className="text-[16px] whitespace-pre-wrap" data-text></p>
          <ul className={SHOTS} data-shots></ul>
        </div>
      </template>

      {/* A screenshot: in the box before sending (with a button to take it off), then in the message. */}
      <template data-staff-tpl="shot">
        <li className="relative">
          {/* Kept in its own shape, so a wide screenshot is not cut to a square. */}
          <img alt="" className="h-[72px] w-auto max-w-[240px] rounded-[10px] border border-line bg-white object-contain" />
          <button type="button" className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-ink text-white" data-remove>
            <Icon name="x" size={14} />
          </button>
        </li>
      </template>

      <template data-staff-tpl="note">
        <div data-staff-msg="claude" className={FROM_CLAUDE}>
          <p className={LABEL}>Claude</p>
          <p className="text-[16px] text-ink" data-text></p>
        </div>
      </template>

      <template data-staff-tpl="blocked">
        <div data-staff-msg="claude" className={FROM_CLAUDE}>
          <p className={LABEL}>Claude</p>
          <p className="text-[16px] font-semibold text-ink">This one needs the web team.</p>
          <p className={TEXT}>Nothing was changed. It is more than a change to the wording, so it has been passed on.</p>
          <ul className={cx(LIST, 'list-disc pl-5 text-[15px] text-ink')} data-reasons>
            <li data-row></li>
          </ul>
        </div>
      </template>

      <template data-staff-tpl="change">
        <div data-staff-msg="claude" data-staff-change className={FROM_CLAUDE}>
          <p className={LABEL}>Claude</p>
          <p className="text-[16px] text-ink" data-summary></p>
          <ol className="grid w-full gap-5" data-items>
            <ChangeRow />
          </ol>
          <p className={NOTE} data-more hidden></p>

          <p className={ROW} data-actions>
            <button type="button" className={button({ size: 'sm' })} data-confirm>
              Looks good, open pull request
            </button>
            <button type="button" className={button({ variant: 'ghost', size: 'sm' })} data-discard>
              Discard
            </button>
            <span className={NOTE}>Or type below to adjust it.</span>
          </p>

          {/* After a confirm: one line per step, added as each one is done. */}
          <ol className={cx(LIST, 'text-[15px] text-ink')} data-progress hidden>
            <li className={TICKED} data-row>
              <Icon name="check" size={16} /> <span data-text></span>
            </li>
          </ol>
          {/* Once the pull request's checks have passed: the second and last yes. */}
          <p className={ROW} data-publish hidden>
            <button type="button" className={button({ size: 'sm' })} data-publish-now>
              Publish to dev
            </button>
            <button type="button" className={button({ variant: 'ghost', size: 'sm' })} data-close-request>
              Close without publishing
            </button>
          </p>
          <p className={ROW} data-published hidden>
            <a href={devUrl} target="_blank" rel="noreferrer" className={LINK}>
              Open dev.greensstorage.com
            </a>
            <button type="button" className={LINK} data-undo>
              Undo this change
            </button>
            <span className={NOTE}>Production is not changed.</span>
          </p>
          <p className={NOTE} data-closed hidden></p>
        </div>
      </template>
    </>
  )
}

function Composer({ limits }) {
  return (
    <form className="grid w-full gap-2" data-staff-form noValidate>
      <label className="text-[15px] font-semibold text-ink" htmlFor="staff-request">
        What should change?
      </label>
      <ul className={SHOTS} data-staff-tray></ul>
      <textarea
        id="staff-request"
        name="request"
        rows={3}
        maxLength={limits.chars}
        className={control}
        aria-describedby="staff-request-hint staff-request-error"
      ></textarea>
      <p id="staff-request-error" className={fieldError} data-staff-error role="alert" hidden></p>
      <p className={cx(ROW, 'justify-between')}>
        <label className={cx(button({ variant: 'ghost', size: 'sm' }), 'cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink')}>
          <Icon name="paperclip" size={16} /> Add a screenshot
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" data-staff-files />
        </label>
        <span className={ROW}>
          <span className={NOTE} data-staff-left></span>
          <button type="submit" className={button({ size: 'sm' })}>
            Send <Icon name="arrow-up" size={16} />
          </button>
        </span>
      </p>
      <p id="staff-request-hint" className={NOTE}>
        Up to {limits.shots} pictures with one request.{' '}
        <span className="max-[760px]:hidden">Paste a screenshot with Ctrl+V, or drop it on the box. Enter sends, Shift+Enter starts a new line.</span>
      </p>
    </form>
  )
}

//   devUrl  the dev site, where a published change appears
//   limits  { chars, daily, shots, shotBytes }: the same numbers as backend/staff_rules.py
//   api     the backend's address, when the page is connected to one; empty, the page
//           runs on example answers and says so
//   signIn  { tenant, client }: the Microsoft tenant and app for staff sign-in; empty,
//           the sign-in button only opens the workspace (a demo or a test on one PC)
export default function StaffPanel({ devUrl, limits, api = '', signIn = { tenant: '', client: '' } }) {
  return (
    <section className="bg-paper pb-section pt-5">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] items-start gap-5 max-[900px]:grid-cols-1')}>
        <div
          className={cx(card, 'grid gap-4 p-6 max-[560px]:p-4')}
          data-staff
          data-api={api}
          data-tenant={signIn.tenant}
          data-client={signIn.client}
          data-daily={limits.daily}
          data-shots={limits.shots}
          data-shot-bytes={limits.shotBytes}
        >
          <p data-staff-demo className={cx(panelLime, 'rounded-[14px] px-3.5 py-2.5 text-[13.5px] text-ink')}>
            Demo: this page is not connected yet. The sign-in, Claude’s answers and the preview are examples. Nothing is sent or published.
          </p>

          <View name="signin" hidden={false}>
            <h2 tabIndex={-1} className={HEADING}>
              Staff sign-in
            </h2>
            <p className={TEXT}>
              For the Greens Storage team. Sign in with your work Microsoft account to ask for a small change to the wording of the website.
            </p>
            <button type="button" className={button()} data-staff-signin>
              <Icon name="key-round" size={18} /> Sign in with Microsoft
            </button>
            <p role="status" className={cx(TEXT, 'text-ink')} data-staff-signin-note hidden></p>
            <p className={NOTE}>
              Here to pay your bill?{' '}
              <a href="/pay-bill/" className={LINK}>
                Pay your bill
              </a>
              .
            </p>
          </View>

          <View name="workspace">
            <div className={cx(ROW, 'w-full justify-between')}>
              <h2 tabIndex={-1} className={HEADING}>
                Website changes
              </h2>
              <p className={cx(ROW, NOTE)}>
                <span>
                  Signed in as <strong className="text-ink" data-staff-person></strong>
                </span>
                <button type="button" className={LINK} data-staff-signout>
                  Sign out
                </button>
              </p>
            </div>

            {/* The conversation. It scrolls by itself once it is long; tabIndex lets a keyboard reach it. */}
            <div
              data-staff-thread
              role="log"
              aria-label="Conversation with Claude"
              tabIndex={0}
              className="grid max-h-[70svh] min-h-[220px] w-full content-start gap-3 overflow-y-auto rounded-[14px] border border-line bg-paper p-3.5"
            >
              <div data-staff-msg="claude" className={FROM_CLAUDE}>
                <p className={LABEL}>Claude</p>
                <p className="text-[16px] text-ink">
                  Tell me what should change on the website. I will show you where it is, the old words and the new words, and a preview. Nothing is
                  published until you confirm.
                </p>
              </div>
            </div>

            <Composer limits={limits} />
            <Templates devUrl={devUrl} />
          </View>
        </div>

        <aside className={cx(card, 'grid gap-3 p-6 max-[560px]:p-4')}>
          <h2 className="text-[15px] font-bold text-ink">How it works</h2>
          <ol className={cx(LIST, 'list-decimal pl-5 text-[15px] text-ink')}>
            {STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <h2 className="mt-2 text-[15px] font-bold text-ink">What this page can change</h2>
          <ul className={cx(LIST, 'text-[15px] text-ink')}>
            {CAN_CHANGE.map((item) => (
              <li className={TICKED} key={item}>
                <Icon name="check" size={16} /> {item}
              </li>
            ))}
          </ul>
          <p className={NOTE}>Layout, photos, links to other sites, new pages and how the site works are not changed here. Ask the web team for those.</p>
          <p className={NOTE}>Screenshots are only for Claude to look at. They are never published.</p>
          <p className={NOTE}>Every change goes to dev first. Production is never changed from this page.</p>
        </aside>
      </div>
    </section>
  )
}
