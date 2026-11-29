/*! ReplyFlow chat widget loader. Embed with:
 *  <script src="https://YOUR-APP/widget.js" data-replyflow="WIDGET_KEY" async></script>
 */
;(function () {
  'use strict'
  var script = document.currentScript || document.querySelector('script[data-replyflow]')
  if (!script || window.__replyflowLoaded) return
  window.__replyflowLoaded = true

  var key = script.getAttribute('data-replyflow')
  if (!key || !/^[a-f0-9]{24}$/.test(key)) {
    console.warn('[ReplyFlow] Missing or invalid data-replyflow widget key.')
    return
  }
  var origin = new URL(script.src).origin
  var accent = script.getAttribute('data-color') || '#e8553a'
  var isOpen = false

  var frame = document.createElement('iframe')
  frame.src = origin + '/widget/' + key
  frame.title = 'Chat with us'
  frame.setAttribute('allow', 'clipboard-write')
  frame.style.cssText =
    'position:fixed;bottom:88px;right:20px;width:380px;height:560px;max-width:calc(100vw - 40px);max-height:calc(100vh - 120px);' +
    'border:0;border-radius:16px;box-shadow:0 12px 48px -8px rgba(28,25,23,.35);z-index:2147483646;' +
    'opacity:0;transform:translateY(12px) scale(.98);pointer-events:none;transition:opacity .2s ease,transform .25s cubic-bezier(.22,1,.36,1);background:#fff'

  var button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('aria-label', 'Open chat')
  button.setAttribute('aria-expanded', 'false')
  button.style.cssText =
    'position:fixed;bottom:20px;right:20px;width:56px;height:56px;border-radius:50%;border:0;cursor:pointer;z-index:2147483647;' +
    'background:' +
    accent +
    ';color:#fff;box-shadow:0 8px 24px -6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;transition:transform .15s ease'
  var chatIcon =
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  var closeIcon =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>'
  button.innerHTML = chatIcon
  button.onmouseenter = function () {
    button.style.transform = 'scale(1.06)'
  }
  button.onmouseleave = function () {
    button.style.transform = 'scale(1)'
  }

  function toggle() {
    isOpen = !isOpen
    frame.style.opacity = isOpen ? '1' : '0'
    frame.style.transform = isOpen ? 'translateY(0) scale(1)' : 'translateY(12px) scale(.98)'
    frame.style.pointerEvents = isOpen ? 'auto' : 'none'
    button.innerHTML = isOpen ? closeIcon : chatIcon
    button.setAttribute('aria-expanded', String(isOpen))
    button.setAttribute('aria-label', isOpen ? 'Close chat' : 'Open chat')
  }
  button.addEventListener('click', toggle)
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) toggle()
  })

  function mount() {
    document.body.appendChild(frame)
    document.body.appendChild(button)
  }
  if (document.body) mount()
  else document.addEventListener('DOMContentLoaded', mount)
})()
