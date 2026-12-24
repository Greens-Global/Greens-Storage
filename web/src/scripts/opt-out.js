// Whether this browser has opted out of Google Analytics and Google Ads.
import { OPT_OUT_KEY } from '../lib/google.js'

// The browser asks every website not to sell or share (Global Privacy Control).
export const hasSignal = () => navigator.globalPrivacyControl === true

// The visitor pressed the button in the Privacy Policy (privacy-choice.js).
export function hasOptedOut() {
  try {
    return localStorage.getItem(OPT_OUT_KEY) !== null
  } catch {
    return false // storage is blocked, so no choice could be kept
  }
}
