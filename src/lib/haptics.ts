/**
 * A light tap of the phone's vibration motor. iPhones don't let web apps
 * vibrate, but since iOS 18 toggling a switch-style checkbox gives a haptic
 * tick, so this flips a hidden one. Elsewhere it uses navigator.vibrate, and
 * it does nothing where neither exists. Only call it from a tap.
 */
let label: HTMLLabelElement | null = null

export function haptic(): void {
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(10)
      return
    }
    if (!label) {
      const input = document.createElement('input')
      input.type = 'checkbox'
      input.setAttribute('switch', '')
      input.id = 'haptic-switch'
      input.tabIndex = -1
      input.setAttribute('aria-hidden', 'true')
      label = document.createElement('label')
      label.htmlFor = input.id
      label.setAttribute('aria-hidden', 'true')
      const box = document.createElement('div')
      box.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'
      box.append(input, label)
      document.body.append(box)
    }
    // Keep the keyboard up if a field had focus.
    const focused = document.activeElement
    label.click()
    if (focused instanceof HTMLElement && document.activeElement !== focused) focused.focus({ preventScroll: true })
  } catch {
    // No haptics here; nothing to do.
  }
}
