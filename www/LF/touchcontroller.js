/*\
 * touchcontroller.js
 * Upgraded Mobile Touch + Hybrid Keyboard Gamepad for LF2 Mobile (iOS / Android / PWA)
 * - Virtual 8-way analog joystick (multi-touch + pointer support)
 * - Classic A / J / D arcade buttons
 * - One-tap LF2 Special Combo buttons (D->A, D^A, DvA, D->J, RUN)
 * - Simultaneous keyboard support (WASD/Arrows + J/K/L or S/Q/Z)
\*/
define(['LF/util'], function (util) {
  const controllers = []
  let activePlayerRef = null

  function haptic(ms) {
    try {
      if (navigator && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms || 10)
      }
    } catch (e) { }
  }

  function getFacingDir(con) {
    if (con && con.joyDir && (con.joyDir.left || con.joyDir.right)) {
      return con.joyDir.left ? 'left' : 'right'
    }
    if (activePlayerRef && activePlayerRef.ps && activePlayerRef.ps.dir) {
      return activePlayerRef.ps.dir === 'left' ? 'left' : 'right'
    }
    return 'right'
  }

  // Hybrid keyboard bindings mapped to LF2 logical keys
  const KEYBOARD_MAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down', KeyX: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    KeyJ: 'att', Enter: 'att', KeyZ: 'att',
    KeyK: 'jump', Space: 'jump', KeyQ: 'jump',
    KeyL: 'def', ShiftLeft: 'def', ShiftRight: 'def', KeyC: 'def'
  }

  const FN_KEYBOARD_MAP = {
    Escape: 'F1',
    F1: 'F1',
    F2: 'F2',
    F4: 'F4',
    F7: 'F7',
    F8: 'F8'
  }

  function TC(config) {
    const $ = this
    $.config = config || { layout: 'gamepad' }
    $.child = []
    $.sync = true
    $.pause_state = false
    $.hidden = true
    $.state = {}
    $.desired = {}
    $.kbState = {}
    $.touchState = {}
    $.joyDir = { up: false, down: false, left: false, right: false }
    $.runHoldDir = null
    $.queuedEvents = [] // array of [key, down]
    $.button = {}
    $.el = null

    if ($.config.layout === 'gamepad') {
      $.keys = ['up', 'down', 'left', 'right', 'def', 'jump', 'att']
      $.keys.forEach(function (k) {
        $.state[k] = 0
        $.kbState[k] = 0
        $.touchState[k] = 0
      })
      $.buildGamepadUI()
      $.bindKeyboard(KEYBOARD_MAP)
    } else if ($.config.layout === 'functionkey') {
      $.keys = ['F1', 'F2', 'F4', 'F7', 'F8']
      $.keys.forEach(function (k) {
        $.state[k] = 0
        $.kbState[k] = 0
        $.touchState[k] = 0
      })
      $.buildFunctionUI()
      $.bindKeyboard(FN_KEYBOARD_MAP)
    }

    controllers.push(this)
    $.hide()
  }

  TC.enabled = true
  TC.preventDefault = false
  TC.enable = function (en) {
    TC.enabled = !!en
  }
  TC.setPlayerRef = function (ch) {
    activePlayerRef = ch || null
  }
  TC.setCallbacks = function (cbs) {
    TC.callbacks = cbs || {}
  }

  TC.prototype.type = 'touch'

  TC.prototype.bindKeyboard = function (map) {
    const $ = this
    window.addEventListener('keydown', function (e) {
      if ($.hidden || !TC.enabled) return
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return
      const mapped = map[e.code]
      if (!mapped) return
      e.preventDefault()
      if (!$.kbState[mapped]) {
        $.kbState[mapped] = 1
        if (!$.sync) $.fetch()
      }
    }, false)

    window.addEventListener('keyup', function (e) {
      const mapped = map[e.code]
      if (!mapped) return
      if ($.kbState[mapped]) {
        $.kbState[mapped] = 0
        if (!$.sync) $.fetch()
      }
    }, false)
  }

  TC.prototype.buildGamepadUI = function () {
    const $ = this
    const holder = util.div('touch_control_holder')
    const root = document.createElement('div')
    root.className = 'mobile-gamepad'
    holder.appendChild(root)
    $.el = root

    // Prevent iOS/Android long-press menu or zoom on gamepad controls
    root.addEventListener('contextmenu', function (e) { e.preventDefault() }, { passive: false })

    // --- LEFT: Virtual Analog Joystick ---
    const joyZone = document.createElement('div')
    joyZone.className = 'joy-zone'
    joyZone.innerHTML =
      '<div class="joy-base">' +
        '<div class="joy-arrows">' +
          '<span class="ja-up">▲</span>' +
          '<span class="ja-down">▼</span>' +
          '<span class="ja-left">◀</span>' +
          '<span class="ja-right">▶</span>' +
        '</div>' +
        '<div class="joy-knob"></div>' +
      '</div>'
    root.appendChild(joyZone)

    const joyBase = joyZone.querySelector('.joy-base')
    const joyKnob = joyZone.querySelector('.joy-knob')
    let joyPointerId = null

    function updateJoystick(clientX, clientY) {
      const rect = joyBase.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const maxR = rect.width * 0.42
      let dx = clientX - cx
      let dy = clientY - cy
      const dist = Math.hypot(dx, dy)
      if (dist > maxR) {
        dx = (dx / dist) * maxR
        dy = (dy / dist) * maxR
      }
      joyKnob.style.transform = 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px)'

      const deadzone = rect.width * 0.14
      const next = { up: false, down: false, left: false, right: false }
      if (dist > deadzone) {
        const angle = Math.atan2(dy, dx) * (180 / Math.PI) // -180..180
        // 8-way generous directional sectors
        if (angle >= -67.5 && angle <= 67.5) next.right = true
        if (angle >= 112.5 || angle <= -112.5) next.left = true
        if (angle >= 22.5 && angle <= 157.5) next.down = true
        if (angle <= -22.5 && angle >= -157.5) next.up = true
      }
      $.joyDir = next
      $.touchState.up = next.up ? 1 : 0
      $.touchState.down = next.down ? 1 : 0
      $.touchState.left = next.left ? 1 : 0
      $.touchState.right = next.right ? 1 : 0
      joyZone.classList.toggle('dir-up', next.up)
      joyZone.classList.toggle('dir-down', next.down)
      joyZone.classList.toggle('dir-left', next.left)
      joyZone.classList.toggle('dir-right', next.right)
      if (!$.sync) $.fetch()
    }

    function resetJoystick() {
      joyPointerId = null
      joyKnob.style.transform = 'translate(0px, 0px)'
      $.joyDir = { up: false, down: false, left: false, right: false }
      $.touchState.up = 0
      $.touchState.down = 0
      $.touchState.left = 0
      $.touchState.right = 0
      joyZone.classList.remove('active', 'dir-up', 'dir-down', 'dir-left', 'dir-right')
      if (!$.sync) $.fetch()
    }

    joyZone.addEventListener('pointerdown', function (e) {
      if (joyPointerId !== null) return
      e.preventDefault()
      joyPointerId = e.pointerId
      try { joyZone.setPointerCapture(e.pointerId) } catch (err) { }
      joyZone.classList.add('active')
      updateJoystick(e.clientX, e.clientY)
    }, { passive: false })

    joyZone.addEventListener('pointermove', function (e) {
      if (e.pointerId !== joyPointerId) return
      e.preventDefault()
      updateJoystick(e.clientX, e.clientY)
    }, { passive: false })

    joyZone.addEventListener('pointerup', function (e) {
      if (e.pointerId !== joyPointerId) return
      e.preventDefault()
      resetJoystick()
    }, { passive: false })

    joyZone.addEventListener('pointercancel', function (e) {
      if (e.pointerId !== joyPointerId) return
      resetJoystick()
    }, { passive: false })

    // --- QUICK SPECIAL SKILLS ROW (Direct child for portrait full-width bar & landscape right stack) ---
    const skillRow = document.createElement('div')
    skillRow.className = 'skill-row'
    root.appendChild(skillRow)

    const skills = [
      { id: 'skill_run', label: '衝刺', sub: 'RUN', cls: 'skill-run', type: 'run' },
      { id: 'skill_dfa', label: '氣功', sub: 'D→A', cls: 'skill-dfa', seq: function () { return ['def', getFacingDir($), 'att'] } },
      { id: 'skill_dua', label: '上技', sub: 'D↑A', cls: 'skill-dua', seq: function () { return ['def', 'up', 'att'] } },
      { id: 'skill_dda', label: '下技', sub: 'D↓A', cls: 'skill-dda', seq: function () { return ['def', 'down', 'att'] } },
      { id: 'skill_dfj', label: '特技', sub: 'D→J', cls: 'skill-dfj', seq: function () { return ['def', getFacingDir($), 'jump'] } }
    ]

    skills.forEach(function (sk) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'skill-btn ' + sk.cls
      btn.innerHTML = '<span class="sk-main">' + sk.label + '</span><span class="sk-sub">' + sk.sub + '</span>'
      skillRow.appendChild(btn)

      let activePid = null
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault()
        e.stopPropagation()
        activePid = e.pointerId
        try { btn.setPointerCapture(e.pointerId) } catch (err) { }
        btn.classList.add('pressed')
        haptic(14)
        if (sk.type === 'run') {
          const dir = getFacingDir($)
          $.runHoldDir = dir
          $.queueKeySeq([dir, dir], dir)
        } else {
          $.queueKeySeq(sk.seq())
        }
      }, { passive: false })

      function releaseSkill(e) {
        if (activePid !== null && e.pointerId !== activePid) return
        activePid = null
        btn.classList.remove('pressed')
        if (sk.type === 'run' && $.runHoldDir) {
          $.runHoldDir = null
        }
      }
      btn.addEventListener('pointerup', releaseSkill, { passive: false })
      btn.addEventListener('pointercancel', releaseSkill, { passive: false })
    })

    // Main A / J / D arcade buttons
    const mainRow = document.createElement('div')
    mainRow.className = 'main-btn-cluster'
    root.appendChild(mainRow)

    const mainButtons = [
      { key: 'def', label: 'D', sub: '防禦', cls: 'btn-def' },
      { key: 'jump', label: 'J', sub: '跳躍', cls: 'btn-jump' },
      { key: 'att', label: 'A', sub: '攻擊', cls: 'btn-att' }
    ]

    mainButtons.forEach(function (mb) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'arcade-btn ' + mb.cls
      btn.innerHTML = '<span class="ab-key">' + mb.label + '</span><span class="ab-sub">' + mb.sub + '</span>'
      mainRow.appendChild(btn)
      $.button[mb.key] = { el: btn }

      const activePointers = new Set()
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault()
        e.stopPropagation()
        activePointers.add(e.pointerId)
        try { btn.setPointerCapture(e.pointerId) } catch (err) { }
        btn.classList.add('pressed')
        $.touchState[mb.key] = 1
        haptic(mb.key === 'att' ? 12 : 8)
        if (!$.sync) $.fetch()
      }, { passive: false })

      function onUp(e) {
        activePointers.delete(e.pointerId)
        if (activePointers.size === 0) {
          btn.classList.remove('pressed')
          $.touchState[mb.key] = 0
          if (!$.sync) $.fetch()
        }
      }
      btn.addEventListener('pointerup', onUp, { passive: false })
      btn.addEventListener('pointercancel', onUp, { passive: false })
    })

    // Subtle portrait-only handheld console footer hint
    const deckTip = document.createElement('div')
    deckTip.className = 'portrait-deck-tip'
    deckTip.textContent = '📱 橫轉手機可自動切換寬螢幕 ｜ 走過 🥛牛奶補血 · 🍺啤酒補魔'
    root.appendChild(deckTip)
  }

  TC.prototype.buildFunctionUI = function () {
    const $ = this
    const holder = util.div('touch_control_holder')
    const bar = document.createElement('div')
    bar.className = 'mobile-topbar-actions'
    holder.appendChild(bar)
    $.el = bar

    const items = [
      { id: 'pause', key: 'F1', icon: '⏸', label: '暫停' },
      { id: 'sound', icon: '🔊', label: '音效' },
      { id: 'pad', icon: '🎮', label: '按鍵' },
      { id: 'fullscreen', icon: '⛶', label: '全螢幕' },
      { id: 'menu', icon: '☰', label: '選單' }
    ]

    items.forEach(function (it) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'top-action-btn top-btn-' + it.id
      btn.innerHTML = '<span class="ta-icon">' + it.icon + '</span><span class="ta-label">' + it.label + '</span>'
      bar.appendChild(btn)
      $.button[it.id] = { el: btn }

      btn.addEventListener('click', function (e) {
        e.preventDefault()
        e.stopPropagation()
        haptic(8)
        if (it.id === 'pause') {
          $.queueKeySeq(['F1'])
          if (TC.callbacks && TC.callbacks.onPauseToggle) {
            TC.callbacks.onPauseToggle()
          }
        } else if (it.id === 'sound') {
          if (TC.callbacks && TC.callbacks.onSoundToggle) {
            const muted = TC.callbacks.onSoundToggle()
            btn.querySelector('.ta-icon').textContent = muted ? '🔇' : '🔊'
          }
        } else if (it.id === 'pad') {
          const pad = document.querySelector('.mobile-gamepad')
          if (pad) {
            const nextHidden = !pad.classList.contains('pad-hidden')
            pad.classList.toggle('pad-hidden', nextHidden)
            btn.classList.toggle('dimmed', nextHidden)
          }
        } else if (it.id === 'fullscreen') {
          try {
            if (!document.fullscreenElement) {
              const req = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen
              if (req) req.call(document.documentElement)
              if (screen && screen.orientation && screen.orientation.lock) {
                screen.orientation.lock('landscape').catch(function () { })
              }
            } else {
              const exit = document.exitFullscreen || document.webkitExitFullscreen
              if (exit) exit.call(document)
            }
          } catch (err) { }
        } else if (it.id === 'menu') {
          if (TC.callbacks && TC.callbacks.onOpenMenu) {
            TC.callbacks.onOpenMenu()
          } else {
            $.queueKeySeq(['F4'])
          }
        }
      })
    })
  }

  // Queue a crisp key sequence (e.g. ['def', 'right', 'att']) for combodec
  TC.prototype.queueKeySeq = function (seq, holdEndKey) {
    const $ = this
    for (let i = 0; i < seq.length; i++) {
      const k = seq[i]
      $.queuedEvents.push([k, 0])
      $.queuedEvents.push([k, 1])
      if (!(holdEndKey && i === seq.length - 1 && k === holdEndKey)) {
        $.queuedEvents.push([k, 0])
      }
    }
    if (!$.sync) $.fetch()
  }

  TC.prototype.resize = function () {
    // Handled responsively via CSS Flexbox & viewport units + safe-area insets
  }

  TC.prototype.paused = function (pause) {
    this.pause_state = !!pause
    if (this.button && this.button.pause && this.button.pause.el) {
      const ic = this.button.pause.el.querySelector('.ta-icon')
      const lb = this.button.pause.el.querySelector('.ta-label')
      if (ic) ic.textContent = pause ? '▶' : '⏸'
      if (lb) lb.textContent = pause ? '繼續' : '暫停'
    }
  }

  TC.prototype.hide = function () {
    this.hidden = true
    this.clear_states()
    if (this.el) {
      this.el.style.display = 'none'
    }
  }

  TC.prototype.show = function () {
    this.hidden = false
    if (this.el) {
      this.el.style.display = ''
    }
  }

  TC.prototype.restart = function () {
    this.clear_states()
    if (this.config.layout === 'functionkey') {
      this.paused(false)
    }
  }

  TC.prototype.clear_states = function () {
    const $ = this
    $.queuedEvents.length = 0
    $.runHoldDir = null
    $.joyDir = { up: false, down: false, left: false, right: false }
    if ($.keys) {
      $.keys.forEach(function (k) {
        $.state[k] = 0
        $.touchState[k] = 0
        $.kbState[k] = 0
      })
    }
  }

  TC.prototype.emitKey = function (key, down) {
    const $ = this
    for (let i = 0; i < $.child.length; i++) {
      if ($.child[i] && $.child[i].key) {
        $.child[i].key(key, down)
      }
    }
    $.state[key] = down
  }

  TC.prototype.fetch = function () {
    const $ = this
    if (!TC.enabled) return

    // 1. Flush queued combo / quick-skill events first (so combodec receives exact taps)
    if ($.queuedEvents.length > 0) {
      const evs = $.queuedEvents.splice(0, $.queuedEvents.length)
      for (let i = 0; i < evs.length; i++) {
        const k = evs[i][0]
        const down = evs[i][1]
        if (down && $.state[k]) {
          $.emitKey(k, 0)
        }
        if (down !== $.state[k]) {
          $.emitKey(k, down)
        }
      }
    }

    // 2. Reconcile held touch + joystick + runHold + keyboard state
    for (let i = 0; i < $.keys.length; i++) {
      const k = $.keys[i]
      const down = ($.touchState[k] || $.kbState[k] || ($.runHoldDir === k)) ? 1 : 0
      if (down !== $.state[k]) {
        $.emitKey(k, down)
      }
    }
  }

  TC.prototype.flush = function () {
    this.queuedEvents.length = 0
  }

  return TC
})
