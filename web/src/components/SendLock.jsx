// A padlock for a form's send button, drawn here so its shackle can move: open while
// the form is being filled in, shut once the message has gone. The movement is in
// src/styles/motion.css and src/scripts/send-lock.js sets it off.
export default function SendLock() {
  return (
    <svg className="send-lock" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path className="shackle" d="M7 13V8a5 5 0 0 1 10 0v3" />
      <rect x="4.5" y="11" width="15" height="10" rx="2.2" fill="currentColor" stroke="none" />
    </svg>
  )
}
