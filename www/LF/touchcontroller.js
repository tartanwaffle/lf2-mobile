/*\
 * touchcontroller.js
 * Modern Mobile Action Game Controller (ARPG / MOBA Style) for LF2 Mobile
 * - Left: Dynamic Floating 8-Way Analog Thumbstick (snaps to thumb + outer-rim Auto-Sprint!)
 * - Right: Curved Fan/Arc Skill Wheel centered around a large Primary Attack orb
 *   - Inner ring: Defend (防禦), Jump (跳躍), Dash (衝刺)
 *   - Outer arc: 4 Character-Specific Named LF2 Special Skill Orbs with live MP readiness glow
 * - Simultaneous keyboard support (WASD/Arrows + J/K/L)
\*/
define(['LF/util'], function (util) {
  const controllers = []
  let activePlayerRef = null

  // Character-specific LF2 special move labels for the 4 outer skill orbs
  const CHAR_SKILLS = {
    11: { dfa: ['🔥', '氣功波'], dua: ['🐉', '昇龍霸'], dda: ['👊', '百烈拳'], dfj: ['⚡', '飛龍拳'] },
    10: { dfa: ['🌀', '氣功波'], dua: ['🐯', '虎翔霸'], dda: ['🦶', '腳刀'],   dfj: ['✨', '瞬移'] },
    9:  { dfa: ['💫', '氣功波'], dua: ['🎯', '追蹤波'], dda: ['🌪️', '旋風腿'], dfj: ['🦵', '百烈腳'] },
    8:  { dfa: ['❄️', '冷凍波'], dua: ['🌀', '冰龍捲'], dda: ['🗡️', '造冰劍'], dfj: ['🧊', '冰柱'] },
    7:  { dfa: ['🔥', '豪火球'], dua: ['🌋', '烈火焚'], dda: ['💥', '大轟炸'], dfj: ['☄️', '烈焰跑'] },
    6:  { dfa: ['⚡', '落雷霸'], dua: ['🌪️', '旋風斬'], dda: ['💪', '衝刺掌'], dfj: ['🦅', '鳳凰舞'] },
    5:  { dfa: ['✴️', '五連鏢'], dua: ['👻', '隱身術'], dda: ['👥', '分身術'], dfj: ['🗡️', '瞬刺'] },
    4:  { dfa: ['🏹', '穿空箭'], dua: ['🎵', '魔王笛'], dda: ['🖐️', '降龍掌'], dfj: ['🎯', '五連矢'] },
    2:  { dfa: ['🔮', '氣功波'], dua: ['💚', '治療術'], dda: ['💿', '氣旋斬'], dfj: ['🛡️', '防護罩'] },
    1:  { dfa: ['⚔️', '破空斬'], dua: ['👑', '霸王斬'], dda: ['💀', '鬼哭斬'], dfj: ['🐉', '屠龍斬'] },
    30: { dfa: ['👊', '衝拳'],   dua: ['⬆️', '上勾拳'], dda: ['💥', '重砸'],   dfj: ['💨', '突進'] }
  }

  const DEFAULT_SKILLS = {
    dfa: ['🔥', '氣功'],
    dua: ['⬆️', '上技'],
    dda: ['⬇️', '下技'],
    dfj: ['✨', '特技']
  }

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
    $.kbState = {}
    $.touchState = {}
    $.joyDir = { up: false, down: false, left: false, right: false }
    $.runHoldDir = null
    $.autoSprintDir = null
    $.queuedEvents = []
    $.button = {}
    $.skillButtons = {}
    $.el = null
    $.mpCheckTick = 0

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
    const charId = ch && ch.id
    for (let i = 0; i < controllers.length; i++) {
      if (controllers[i].updateSkillLabels) {
        controllers[i].updateSkillLabels(charId)
      }
    }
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

  TC.prototype.updateSkillLabels = function (charId) {
    const $ = this
    const set = CHAR_SKILLS[charId] || DEFAULT_SKILLS
    ;['dfa', 'dua', 'dda', 'dfj'].forEach(function (id) {
      const btn = $.skillButtons[id]
      if (!btn || !set[id]) return
      const iconEl = btn.querySelector('.orb-icon')
      const nameEl = btn.querySelector('.orb-name')
      if (iconEl) iconEl.textContent = set[id][0]
      if (nameEl) nameEl.textContent = set[id][1]
    })
  }

  TC.prototype.updateMpStates = function () {
    const $ = this
    if (!activePlayerRef || !activePlayerRef.health) return
    const mp = activePlayerRef.health.mp || 0
    const lowMp = mp < 75
    ;['dfa', 'dua', 'dda', 'dfj'].forEach(function (id) {
      const btn = $.skillButtons[id]
      if (btn) {
        btn.classList.toggle('low-mp', lowMp)
      }
    })
  }

  TC.prototype.buildGamepadUI = function () {
    const $ = this
    const holder = util.div('touch_control_holder')
    const root = document.createElement('div')
    root.className = 'mobile-gamepad arpg-pad'
    holder.appendChild(root)
    $.el = root

    root.addEventListener('contextmenu', function (e) { e.preventDefault() }, { passive: false })

    // =====================================================
    // LEFT: Dynamic Floating Analog Thumbstick (ARPG Style)
    // =====================================================
    const joyZone = document.createElement('div')
    joyZone.className = 'joy-touch-area'
    joyZone.innerHTML =
      '<div class="joy-ring">' +
        '<div class="joy-arc-glow"></div>' +
        '<div class="joy-sprint-badge">RUN</div>' +
        '<div class="joy-ticks">' +
          '<span class="jt-up"></span>' +
          '<span class="jt-down"></span>' +
          '<span class="jt-left"></span>' +
          '<span class="jt-right"></span>' +
        '</div>' +
        '<div class="joy-thumb"></div>' +
      '</div>'
    root.appendChild(joyZone)

    const joyRing = joyZone.querySelector('.joy-ring')
    const joyThumb = joyZone.querySelector('.joy-thumb')
    const joyArcGlow = joyZone.querySelector('.joy-arc-glow')
    let joyPointerId = null
    let originX = 0
    let originY = 0
    let baseCenterX = 0
    let baseCenterY = 0

    function updateJoystick(clientX, clientY) {
      const maxR = (joyRing.offsetWidth || 128) * 0.42
      let dx = clientX - originX
      let dy = clientY - originY
      const dist = Math.hypot(dx, dy)
      let clampedDx = dx
      let clampedDy = dy
      if (dist > maxR) {
        clampedDx = (dx / dist) * maxR
        clampedDy = (dy / dist) * maxR
      }
      joyThumb.style.transform = 'translate(' + clampedDx.toFixed(1) + 'px, ' + clampedDy.toFixed(1) + 'px)'

      const deadzone = maxR * 0.24
      const next = { up: false, down: false, left: false, right: false }
      let sprinting = false

      if (dist > deadzone) {
        const angleRad = Math.atan2(dy, dx)
        const angleDeg = angleRad * (180 / Math.PI)
        joyArcGlow.style.opacity = '1'
        joyArcGlow.style.transform = 'rotate(' + (angleDeg + 90).toFixed(1) + 'deg)'

        if (angleDeg >= -67.5 && angleDeg <= 67.5) next.right = true
        if (angleDeg >= 112.5 || angleDeg <= -112.5) next.left = true
        if (angleDeg >= 22.5 && angleDeg <= 157.5) next.down = true
        if (angleDeg <= -22.5 && angleDeg >= -157.5) next.up = true

        // Outer-rim Auto-Sprint (real mobile ARPG feel: push thumbstick fully left/right to sprint!)
        const horizDominant = Math.abs(dx) > Math.abs(dy) * 1.15
        if (dist >= maxR * 0.86 && horizDominant) {
          const dir = dx > 0 ? 'right' : 'left'
          sprinting = true
          if ($.autoSprintDir !== dir) {
            $.autoSprintDir = dir
            $.queueKeySeq([dir, dir], dir)
            haptic(8)
          }
        } else {
          $.autoSprintDir = null
        }
      } else {
        joyArcGlow.style.opacity = '0'
        $.autoSprintDir = null
      }

      $.joyDir = next
      $.touchState.up = next.up ? 1 : 0
      $.touchState.down = next.down ? 1 : 0
      $.touchState.left = next.left ? 1 : 0
      $.touchState.right = next.right ? 1 : 0
      joyRing.classList.toggle('sprinting', sprinting)
      if (!$.sync) $.fetch()
    }

    function resetJoystick() {
      joyPointerId = null
      $.autoSprintDir = null
      joyRing.style.transform = 'translate(0px, 0px)'
      joyThumb.style.transform = 'translate(0px, 0px)'
      joyArcGlow.style.opacity = '0'
      joyRing.classList.remove('active', 'sprinting')
      $.joyDir = { up: false, down: false, left: false, right: false }
      $.touchState.up = 0
      $.touchState.down = 0
      $.touchState.left = 0
      $.touchState.right = 0
      if (!$.sync) $.fetch()
    }

    joyZone.addEventListener('pointerdown', function (e) {
      if (joyPointerId !== null) return
      e.preventDefault()
      joyPointerId = e.pointerId
      try { joyZone.setPointerCapture(e.pointerId) } catch (err) { }

      // Floating dynamic center: shift ring smoothly to where thumb lands (clamped within touch area)
      const zoneRect = joyZone.getBoundingClientRect()
      const ringW = joyRing.offsetWidth || 128
      baseCenterX = zoneRect.left + zoneRect.width / 2
      baseCenterY = zoneRect.top + zoneRect.height / 2
      const maxShiftX = Math.max(0, (zoneRect.width - ringW) / 2 - 4)
      const maxShiftY = Math.max(0, (zoneRect.height - ringW) / 2 - 4)
      const shiftX = Math.max(-maxShiftX, Math.min(maxShiftX, e.clientX - baseCenterX))
      const shiftY = Math.max(-maxShiftY, Math.min(maxShiftY, e.clientY - baseCenterY))
      originX = baseCenterX + shiftX
      originY = baseCenterY + shiftY
      joyRing.style.transform = 'translate(' + shiftX.toFixed(1) + 'px, ' + shiftY.toFixed(1) + 'px)'
      joyRing.classList.add('active')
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

    // =====================================================
    // RIGHT: ARPG Curved Fan / Arc Skill Wheel
    // =====================================================
    const wheel = document.createElement('div')
    wheel.className = 'arpg-skill-wheel'
    root.appendChild(wheel)

    // Helper for spawning tap ripple visual effect
    function triggerRipple(btn) {
      btn.classList.remove('ripple-go')
      void btn.offsetWidth
      btn.classList.add('ripple-go')
    }

    // 1. Primary Attack Orb (Bottom-Right Anchor) + Inner Core Buttons (Defend, Jump, Dash)
    const coreButtons = [
      { key: 'att', icon: '⚔️', label: '攻擊', cls: 'wheel-orb orb-attack' },
      { key: 'def', icon: '🛡️', label: '防禦', cls: 'wheel-orb orb-defend' },
      { key: 'jump', icon: '⬆️', label: '跳躍', cls: 'wheel-orb orb-jump' }
    ]

    coreButtons.forEach(function (cb) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = cb.cls
      btn.innerHTML =
        '<span class="orb-icon">' + cb.icon + '</span>' +
        '<span class="orb-name">' + cb.label + '</span>'
      wheel.appendChild(btn)
      $.button[cb.key] = { el: btn }

      const activePointers = new Set()
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault()
        e.stopPropagation()
        activePointers.add(e.pointerId)
        try { btn.setPointerCapture(e.pointerId) } catch (err) { }
        btn.classList.add('pressed')
        triggerRipple(btn)
        $.touchState[cb.key] = 1
        haptic(cb.key === 'att' ? 14 : 9)
        if (!$.sync) $.fetch()
      }, { passive: false })

      function onUp(e) {
        activePointers.delete(e.pointerId)
        if (activePointers.size === 0) {
          btn.classList.remove('pressed')
          $.touchState[cb.key] = 0
          if (!$.sync) $.fetch()
        }
      }
      btn.addEventListener('pointerup', onUp, { passive: false })
      btn.addEventListener('pointercancel', onUp, { passive: false })
    })

    // 2. Dash / Sprint Orb (Inner Top)
    const dashBtn = document.createElement('button')
    dashBtn.type = 'button'
    dashBtn.className = 'wheel-orb orb-dash'
    dashBtn.innerHTML = '<span class="orb-icon">⚡</span><span class="orb-name">衝刺</span>'
    wheel.appendChild(dashBtn)
    ;(function (btn) {
      let pid = null
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault()
        e.stopPropagation()
        pid = e.pointerId
        try { btn.setPointerCapture(e.pointerId) } catch (err) { }
        btn.classList.add('pressed')
        triggerRipple(btn)
        haptic(10)
        const dir = getFacingDir($)
        $.runHoldDir = dir
        $.queueKeySeq([dir, dir], dir)
      }, { passive: false })
      function onUp(e) {
        if (pid !== null && e.pointerId !== pid) return
        pid = null
        btn.classList.remove('pressed')
        $.runHoldDir = null
      }
      btn.addEventListener('pointerup', onUp, { passive: false })
      btn.addEventListener('pointercancel', onUp, { passive: false })
    }(dashBtn))

    // 3. Outer Skill Arc (4 Character-Specific Named Special Orbs)
    const specialOrbs = [
      { id: 'dfa', cls: 'wheel-orb orb-skill orb-sk1', icon: '🔥', name: '氣功波', tag: 'D→A', seq: function () { return ['def', getFacingDir($), 'att'] } },
      { id: 'dua', cls: 'wheel-orb orb-skill orb-sk2', icon: '🐉', name: '昇龍霸', tag: 'D↑A', seq: function () { return ['def', 'up', 'att'] } },
      { id: 'dda', cls: 'wheel-orb orb-skill orb-sk3', icon: '👊', name: '百烈拳', tag: 'D↓A', seq: function () { return ['def', 'down', 'att'] } },
      { id: 'dfj', cls: 'wheel-orb orb-skill orb-sk4', icon: '✨', name: '飛龍拳', tag: 'D→J', seq: function () { return ['def', getFacingDir($), 'jump'] } }
    ]

    specialOrbs.forEach(function (sp) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = sp.cls
      btn.setAttribute('data-skill', sp.id)
      btn.innerHTML =
        '<span class="orb-icon">' + sp.icon + '</span>' +
        '<span class="orb-name">' + sp.name + '</span>'
      wheel.appendChild(btn)
      $.skillButtons[sp.id] = btn

      let pid = null
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault()
        e.stopPropagation()
        pid = e.pointerId
        try { btn.setPointerCapture(e.pointerId) } catch (err) { }
        btn.classList.add('pressed')
        triggerRipple(btn)
        haptic(15)
        $.queueKeySeq(sp.seq())
      }, { passive: false })

      function onUp(e) {
        if (pid !== null && e.pointerId !== pid) return
        pid = null
        btn.classList.remove('pressed')
      }
      btn.addEventListener('pointerup', onUp, { passive: false })
      btn.addEventListener('pointercancel', onUp, { passive: false })
    })

    // Subtle portrait-only handheld console footer hint
    const deckTip = document.createElement('div')
    deckTip.className = 'portrait-deck-tip'
    deckTip.textContent = '搖桿推到底自動衝刺 · 橫轉手機即切寬螢幕戰鬥'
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

  TC.prototype.resize = function () { }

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
    if (this.el) this.el.style.display = 'none'
  }

  TC.prototype.show = function () {
    this.hidden = false
    if (this.el) this.el.style.display = ''
  }

  TC.prototype.restart = function () {
    this.clear_states()
    if (this.config.layout === 'functionkey') this.paused(false)
  }

  TC.prototype.clear_states = function () {
    const $ = this
    $.queuedEvents.length = 0
    $.runHoldDir = null
    $.autoSprintDir = null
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

    if ($.config.layout === 'gamepad' && ++$.mpCheckTick % 10 === 0) {
      $.updateMpStates()
    }

    if ($.queuedEvents.length > 0) {
      const evs = $.queuedEvents.splice(0, $.queuedEvents.length)
      for (let i = 0; i < evs.length; i++) {
        const k = evs[i][0]
        const down = evs[i][1]
        if (down && $.state[k]) $.emitKey(k, 0)
        if (down !== $.state[k]) $.emitKey(k, down)
      }
    }

    for (let i = 0; i < $.keys.length; i++) {
      const k = $.keys[i]
      const down = ($.touchState[k] || $.kbState[k] || ($.runHoldDir === k)) ? 1 : 0
      if (down !== $.state[k]) $.emitKey(k, down)
    }
  }

  TC.prototype.flush = function () {
    this.queuedEvents.length = 0
  }

  return TC
})
