// /version.json: the commit this build was made from, so the "Verify deploy" run on GitHub
// (tools/verify-deploy.mjs) can tell when a merge is live. Cloudflare Pages sets the
// variable on every build; a build on a PC says "local".
export const GET = () => Response.json({ commit: process.env.CF_PAGES_COMMIT_SHA || 'local' })
