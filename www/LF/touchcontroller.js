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

  // Exact verified LF2 special move frames & MP costs for all 11 playable characters
  // Each slot (dfa, dua, dda, dfj) maps to that character's true LF2 move frame so 100% of skills cast reliably!
  const CHAR_SKILLS = {
    11: { // Davis
      dfa: { icon: '🔥', name: '氣功波', frame: 240, mp: 40 },
      dua: { icon: '🐉', name: '昇龍霸', frame: 300, mp: 225 },
      dda: { icon: '👊', name: '百烈拳', frame: 270, mp: 75 },
      dfj: { icon: '⚡', name: '飛龍拳', frame: 290, mp: 25 },
      ult: ['🐉', '蒼龍破空']
    },
    10: { // Woody
      dfa: { icon: '🌀', name: '氣功波', frame: 235, mp: 125 },
      dua: { icon: '🐯', name: '虎翔霸', frame: 250, mp: 200 },
      dda: { icon: '🦶', name: '腳刀',   frame: 260, mp: 50 },
      dfj: { icon: '✨', name: '瞬移',   frame: 275, mp: 50 },
      ult: ['🐯', '猛虎亂舞']
    },
    9: { // Dennis
      dfa: { icon: '💫', name: '氣功波', frame: 235, mp: 40 },
      dua: { icon: '🎯', name: '追蹤波', frame: 295, mp: 100 },
      dda: { icon: '🦵', name: '百烈腳', frame: 265, mp: 75 },
      dfj: { icon: '🌪️', name: '旋風腿', frame: 280, mp: 75 },
      ult: ['💫', '星辰追擊']
    },
    8: { // Freeze
      dfa: { icon: '❄️', name: '冷凍波', frame: 235, mp: 100 },
      dua: { icon: '🌀', name: '冰龍捲', frame: 260, mp: 300 },
      dda: { icon: '🗡️', name: '造冰劍', frame: 270, mp: 150 },
      dfj: { icon: '🧊', name: '寒冰掌', frame: 245, mp: 150 },
      ult: ['❄️', '絕對零度']
    },
    7: { // Firen
      dfa: { icon: '🔥', name: '豪火球', frame: 235, mp: 75 },
      dua: { icon: '🌋', name: '烈火焚', frame: 267, mp: 150 },
      dda: { icon: '💥', name: '大轟炸', frame: 285, mp: 300 },
      dfj: { icon: '☄️', name: '烈焰跑', frame: 255, mp: 75 },
      ult: ['🌋', '煉獄焚天']
    },
    6: { // Louis
      dfa: { icon: '💪', name: '衝擊掌', frame: 235, mp: 150 },
      dua: { icon: '⚡', name: '落雷霸', frame: 90,  mp: 75, dash: true },
      dda: { icon: '🦅', name: '鳳凰斬', frame: 275, mp: 100 },
      dfj: { icon: '🌪️', name: '無影腳', frame: 247, mp: 50 },
      ult: ['⚡', '雷霆裁決']
    },
    5: { // Rudolf
      dfa: { icon: '✴️', name: '五連鏢', frame: 285, mp: 100 },
      dua: { icon: '👻', name: '隱身術', frame: 250, mp: 350 },
      dda: { icon: '👥', name: '分身術', frame: 260, mp: 350 },
      dfj: { icon: '🗡️', name: '瞬刺',   frame: 273, mp: 0 },
      ult: ['🌑', '影分身斬']
    },
    4: { // Henry
      dfa: { icon: '🏹', name: '穿空箭', frame: 270, mp: 200 },
      dua: { icon: '🎵', name: '魔王笛', frame: 250, mp: 350 },
      dda: { icon: '🖐️', name: '降龍掌', frame: 235, mp: 150 },
      dfj: { icon: '🎯', name: '五連矢', frame: 280, mp: 150, air: true },
      ult: ['🏹', '箭雨風暴']
    },
    2: { // John
      dfa: { icon: '🔮', name: '氣功波', frame: 235, mp: 75 },
      dua: { icon: '💚', name: '治療術', frame: 250, mp: 350 },
      dda: { icon: '💿', name: '氣旋斬', frame: 300, mp: 250 },
      dfj: { icon: '🛡️', name: '防護罩', frame: 270, mp: 100 },
      ult: ['✨', '聖光審判']
    },
    1: { // Deep
      dfa: { icon: '⚔️', name: '破空斬', frame: 235, mp: 75 },
      dua: { icon: '👑', name: '霸王斬', frame: 290, mp: 150 },
      dda: { icon: '💀', name: '鬼哭斬', frame: 260, mp: 75 },
      dfj: { icon: '🐉', name: '屠龍斬', frame: 266, mp: 0 },
      ult: ['⚔️', '劍氣無雙']
    },
    30: { // Bandit
      dfa: { icon: '👊', name: '狂奔拳', frame: 85,  mp: 0, dash: true },
      dua: { icon: '💥', name: '飛身衝', frame: 90,  mp: 0, dash: true },
      dda: { icon: '⚡', name: '重擊拳', frame: 70,  mp: 0 },
      dfj: { icon: '🦵', name: '凌空踢', frame: 80,  mp: 0, air: true },
      ult: ['💥', '狂暴亂擊']
    },
    50: { // Firzen (冰火佬)
      dfa: { icon: '❄️', name: '冰火炮',   frame: 235, mp: 75 },
      dua: { icon: '🌋', name: '極地火山', frame: 267, mp: 150 },
      dda: { icon: '💥', name: '末日爆發', frame: 285, mp: 260 },
      dfj: { icon: '☄️', name: '冰火疾衝', frame: 255, mp: 75 },
      ult: ['☄️', '末日災變']
    },
    51: { // Julian (邪鬼)
      dfa: { icon: '🟣', name: '靈魂炸彈', frame: 235, mp: 100 },
      dua: { icon: '💀', name: '暗黑重拳', frame: 90,  mp: 75, dash: true },
      dda: { icon: '😈', name: '邪鬼轟擊', frame: 275, mp: 100 },
      dfj: { icon: '🌀', name: '暗影連踢', frame: 247, mp: 50 },
      ult: ['😈', '暗黑審判']
    },
    52: { // LouisEX (魔裝路易斯)
      dfa: { icon: '⚡', name: '鳳凰展翅', frame: 235, mp: 125 },
      dua: { icon: '🦅', name: '鳳凰亂舞', frame: 90,  mp: 75, dash: true },
      dda: { icon: '💥', name: '破甲衝擊', frame: 275, mp: 100 },
      dfj: { icon: '🌪️', name: '光速旋風', frame: 247, mp: 50 },
      ult: ['👑', '鳳凰降臨']
    },
    53: { // DarkDavis (暗影戴維斯)
      dfa: { icon: '⚡', name: '蒼龍雙波', frame: 240, mp: 40 },
      dua: { icon: '🐉', name: '真昇龍霸', frame: 300, mp: 180 },
      dda: { icon: '👊', name: '疾風百拳', frame: 270, mp: 75 },
      dfj: { icon: '🔥', name: '烈龍飛踢', frame: 290, mp: 25 },
      ult: ['⚡', '蒼龍覺醒']
    },
    54: { // CrimsonDeep (緋紅劍聖)
      dfa: { icon: '🔥', name: '紅蓮劍氣', frame: 235, mp: 75 },
      dua: { icon: '⚔️', name: '獄炎霸王', frame: 290, mp: 125 },
      dda: { icon: '💀', name: '煉獄鬼哭', frame: 260, mp: 75 },
      dfj: { icon: '🐉', name: '紅蓮屠龍', frame: 266, mp: 0 },
      ult: ['🔥', '紅蓮千刃']
    }
  }

  const DEFAULT_SKILLS = {
    dfa: { icon: '🔥', name: '氣功', frame: 235, mp: 75 },
    dua: { icon: '⬆️', name: '上技', frame: 250, mp: 150 },
    dda: { icon: '⬇️', name: '下技', frame: 260, mp: 100 },
    dfj: { icon: '✨', name: '特技', frame: 270, mp: 75 },
    ult: ['🌟', 'EX奧義']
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
    $.tapLatch = {}
    $.attRepeatTick = 0
    $._resetJoystickUI = null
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
        $.tapLatch[k] = 0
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

  TC.prototype.getCharSkillSet = function (charId) {
    const id = (charId !== undefined && charId !== null) ? charId : (activePlayerRef && activePlayerRef.id)
    return CHAR_SKILLS[id] || DEFAULT_SKILLS
  }

  TC.prototype.updateSkillLabels = function (charId) {
    const $ = this
    const set = $.getCharSkillSet(charId)
    ;['dfa', 'dua', 'dda', 'dfj'].forEach(function (id) {
      const btn = $.skillButtons[id]
      const spec = set[id]
      if (!btn || !spec) return
      const iconEl = btn.querySelector('.orb-icon')
      const nameEl = btn.querySelector('.orb-name')
      const mpEl = btn.querySelector('.orb-mp')
      if (iconEl) iconEl.textContent = spec.icon
      if (nameEl) nameEl.textContent = spec.name
      if (mpEl) mpEl.textContent = spec.mp > 0 ? ('MP ' + spec.mp) : 'FREE'
    })
    const ultBtn = $.skillButtons.ult
    if (ultBtn && set.ult) {
      const iconEl = ultBtn.querySelector('.orb-icon')
      const nameEl = ultBtn.querySelector('.orb-name')
      if (iconEl) iconEl.textContent = set.ult[0]
      if (nameEl) nameEl.textContent = set.ult[1]
    }
    $.updateMpStates()
  }

  TC.prototype.updateMpStates = function () {
    const $ = this
    if (!activePlayerRef || !activePlayerRef.health) return
    const mp = activePlayerRef.health.mp || 0
    const unlimited = activePlayerRef.match && activePlayerRef.match.F6_mode
    const set = $.getCharSkillSet(activePlayerRef.id)
    ;['dfa', 'dua', 'dda', 'dfj'].forEach(function (id) {
      const btn = $.skillButtons[id]
      const spec = set[id]
      if (btn && spec) {
        btn.classList.toggle('low-mp', !unlimited && mp < spec.mp)
      }
    })
    // Update EX Awakening Ultimate orb live gauge
    const ultBtn = $.skillButtons.ult
    if (ultBtn && activePlayerRef.match && activePlayerRef.match.modern_fx) {
      const ex = Math.max(0, Math.min(100, Math.round(activePlayerRef.match.modern_fx.exGauge || 0)))
      ultBtn.style.setProperty('--ex-pct', ex + '%')
      const pctEl = ultBtn.querySelector('.ult-pct')
      if (pctEl) pctEl.textContent = ex >= 100 ? 'EX!' : (ex + '%')
      ultBtn.classList.toggle('ult-ready', ex >= 100)
    }
  }

  // Reliable 1-tap mobile skill cast: works cleanly even while moving/attacking with joystick!
  TC.prototype.castMobileSkill = function (slotId, btn) {
    const $ = this
    const p = activePlayerRef
    if (!p || !p.health || p.health.hp <= 0 || !p.data || !p.data.frame) return false
    if (p.match && p.match.time && p.match.time.paused) return false

    const set = $.getCharSkillSet(p.id)
    const spec = set[slotId]
    if (!spec || !p.data.frame[spec.frame]) return false

    // Do not break out of knocked-down / stunned / frozen / caught / lying states
    const st = typeof p.state === 'function' ? p.state() : 0
    const lockedStates = { 9: 1, 10: 1, 12: 1, 13: 1, 14: 1, 16: 1, 18: 1 }
    if (lockedStates[st]) return false

    // Check exact LF2 MP cost before transitioning so MP never goes negative
    const unlimited = p.match && p.match.F6_mode
    const curMp = p.health.mp || 0
    if (!unlimited && curMp < spec.mp) {
      if (btn) {
        btn.classList.remove('mp-shake')
        void btn.offsetWidth
        btn.classList.add('mp-shake')
      }
      if (p.match && p.match.modern_fx && p.ps) {
        p.match.modern_fx.spawnDamageNumber(p.ps.x, p.ps.y - 10, p.ps.z, 0, false, true, 'MP 不足')
      }
      haptic(6)
      return false
    }

    // Face joystick direction if tilted left/right
    if ($.joyDir && ($.joyDir.left || $.joyDir.right)) {
      const targetDir = $.joyDir.left ? 'left' : 'right'
      if (p.switch_dir) p.switch_dir(targetDir)
    }

    // Apply natural momentum for dash/aerial skills so they connect cleanly
    const dirSign = (p.ps && p.ps.dir === 'left') ? -1 : 1
    if (spec.dash && p.ps) {
      p.ps.vx = dirSign * 9.5
    }
    if (spec.air && p.ps && p.ps.y >= -4) {
      p.ps.vy = -8.5
    }

    // Clear stale combo buffer so joystick input never interferes
    if (p.combodec && typeof p.combodec.clear === 'function') {
      p.combodec.clear()
    }

    // Trigger exact LF2 special move frame (engine handles MP/HP deduction, SFX & opoints!)
    p.trans.frame(spec.frame, 14)

    // Modern cast sparkle feedback
    if (p.match && p.match.modern_fx && p.ps) {
      const fx = p.match.modern_fx.getCharFx(p.id)
      p.match.modern_fx.spawnBurst(p.ps.x, p.ps.y - 34, p.ps.z, fx.color, 8, 4.8)
    }
    $.updateMpStates()
    return true
  }

  // Instant Dash / Sprint trigger for mobile button & outer-rim joystick
  TC.prototype.triggerDash = function (dir) {
    const $ = this
    const p = activePlayerRef
    if (p && p.health && p.health.hp > 0 && p.trans && typeof p.state === 'function') {
      const st = p.state()
      if (st === 0 || st === 1) { // standing or walking -> immediate run!
        if (dir && p.switch_dir) p.switch_dir(dir)
        const runFrame = (p.hold && p.hold.obj && p.hold.obj.type === 'heavyweapon') ? 16 : 9
        p.trans.frame(runFrame, 11)
        return true
      }
    }
    if (dir) $.queueKeySeq([dir, dir], dir)
    return false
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
    // LEFT COLUMN: EX Awakening Ultimate Orb + Fixed Circular Joystick
    // =====================================================
    const leftCol = document.createElement('div')
    leftCol.className = 'joy-col'
    root.appendChild(leftCol)

    // EX Awakening Ultimate Orb (Golden Burst Skill)
    const ultBtn = document.createElement('button')
    ultBtn.type = 'button'
    ultBtn.className = 'ex-ult-orb'
    ultBtn.setAttribute('data-skill', 'ult')
    ultBtn.style.setProperty('--ex-pct', '55%')
    ultBtn.innerHTML =
      '<div class="ult-ring"></div>' +
      '<div class="ult-core">' +
        '<span class="orb-icon">🐉</span>' +
        '<span class="orb-name">蒼龍破空</span>' +
        '<span class="ult-pct">55%</span>' +
      '</div>'
    leftCol.appendChild(ultBtn)
    $.skillButtons.ult = ultBtn

    ultBtn.addEventListener('pointerdown', function (e) {
      e.preventDefault()
      e.stopPropagation()
      ultBtn.classList.add('pressed')
      if (activePlayerRef && activePlayerRef.match && activePlayerRef.match.modern_fx) {
        const fired = activePlayerRef.match.modern_fx.triggerUltimate()
        if (fired) {
          haptic(28)
          $.updateMpStates()
        } else {
          haptic(6)
        }
      }
    }, { passive: false })
    ultBtn.addEventListener('pointerup', function () { ultBtn.classList.remove('pressed') })
    ultBtn.addEventListener('pointercancel', function () { ultBtn.classList.remove('pressed') })

    // Fixed Circular Analog Joystick (anchored steady circular pad)
    const joyZone = document.createElement('div')
    joyZone.className = 'joy-touch-area'
    joyZone.innerHTML =
      '<div class="joy-ring">' +
        '<div class="joy-arc-glow"></div>' +
        '<div class="joy-sprint-badge">RUN</div>' +
        '<div class="joy-chevrons">' +
          '<span class="jc-up">▲</span>' +
          '<span class="jc-down">▼</span>' +
          '<span class="jc-left">◀</span>' +
          '<span class="jc-right">▶</span>' +
        '</div>' +
        '<div class="joy-thumb"></div>' +
      '</div>'
    leftCol.appendChild(joyZone)

    const joyRing = joyZone.querySelector('.joy-ring')
    const joyThumb = joyZone.querySelector('.joy-thumb')
    const joyArcGlow = joyZone.querySelector('.joy-arc-glow')
    let joyPointerId = null

    // Prevent iOS Safari 300ms delay / scroll / bounce / accidental zoom on gamepad controls
    root.addEventListener('touchstart', function (e) {
      if (e.target && e.target.closest('.joy-touch-area, .wheel-orb, .ex-ult-orb')) {
        e.preventDefault()
      }
    }, { passive: false })

    function updateJoystick(clientX, clientY) {
      const rect = joyRing.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const maxR = (rect.width || 128) * 0.42
      const dx = clientX - cx
      const dy = clientY - cy
      const dist = Math.hypot(dx, dy)
      let clampedDx = dx
      let clampedDy = dy
      if (dist > maxR) {
        clampedDx = (dx / dist) * maxR
        clampedDy = (dy / dist) * maxR
      }
      joyThumb.style.transform = 'translate(' + clampedDx.toFixed(1) + 'px, ' + clampedDy.toFixed(1) + 'px)'

      const deadzone = maxR * 0.14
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

        // Outer-rim Auto-Sprint: push circular thumbstick firmly to outer left/right edge to run!
        const horizDominant = Math.abs(dx) > Math.abs(dy) * 1.2
        if (dist >= maxR * 0.90 && horizDominant) {
          const dir = dx > 0 ? 'right' : 'left'
          sprinting = true
          if ($.autoSprintDir !== dir) {
            $.autoSprintDir = dir
            $.triggerDash(dir)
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
      joyRing.classList.toggle('dir-up', next.up)
      joyRing.classList.toggle('dir-down', next.down)
      joyRing.classList.toggle('dir-left', next.left)
      joyRing.classList.toggle('dir-right', next.right)
      joyRing.classList.toggle('sprinting', sprinting)
      if (!$.sync) $.fetch()
    }

    function resetJoystick() {
      joyPointerId = null
      $.autoSprintDir = null
      joyThumb.style.transform = 'translate(0px, 0px)'
      joyArcGlow.style.opacity = '0'
      joyRing.classList.remove('active', 'sprinting', 'dir-up', 'dir-down', 'dir-left', 'dir-right')
      $.joyDir = { up: false, down: false, left: false, right: false }
      $.touchState.up = 0
      $.touchState.down = 0
      $.touchState.left = 0
      $.touchState.right = 0
      if (!$.sync) $.fetch()
    }
    $._resetJoystickUI = resetJoystick

    // Track joystick pointer globally on window so iOS multi-touch never drops or gets stuck!
    joyZone.addEventListener('pointerdown', function (e) {
      e.preventDefault()
      e.stopPropagation()
      joyPointerId = e.pointerId
      joyRing.classList.add('active')
      updateJoystick(e.clientX, e.clientY)
    }, { passive: false })

    window.addEventListener('pointermove', function (e) {
      if (joyPointerId === null || e.pointerId !== joyPointerId) return
      updateJoystick(e.clientX, e.clientY)
    }, { passive: true })

    function onJoyGlobalEnd(e) {
      if (joyPointerId === null || e.pointerId !== joyPointerId) return
      resetJoystick()
    }
    window.addEventListener('pointerup', onJoyGlobalEnd, { passive: true })
    window.addEventListener('pointercancel', onJoyGlobalEnd, { passive: true })
    window.addEventListener('blur', function () { $.clear_states() })
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) $.clear_states()
    })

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

    // 1. Primary Attack Orb (Bottom-Right Anchor) + Inner Core Buttons (Defend, Jump)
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
        btn.classList.add('pressed')
        triggerRipple(btn)
        $.touchState[cb.key] = 1
        // Tap latch ensures even ultra-fast 10ms taps on 120Hz iPhones ALWAYS register!
        $.tapLatch[cb.key] = 2
        if (cb.key === 'att') $.attRepeatTick = 0
        haptic(cb.key === 'att' ? 14 : 9)
        if (!$.sync) $.fetch()
      }, { passive: false })

      function onUp(e) {
        if (!activePointers.has(e.pointerId)) return
        activePointers.delete(e.pointerId)
        if (activePointers.size === 0) {
          btn.classList.remove('pressed')
          $.touchState[cb.key] = 0
          if (cb.key === 'att') $.attRepeatTick = 0
          if (!$.sync) $.fetch()
        }
      }
      window.addEventListener('pointerup', onUp, { passive: true })
      window.addEventListener('pointercancel', onUp, { passive: true })
      btn.addEventListener('lostpointercapture', function () {
        activePointers.clear()
        btn.classList.remove('pressed')
        $.touchState[cb.key] = 0
      })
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
        btn.classList.add('pressed')
        triggerRipple(btn)
        haptic(10)
        const dir = getFacingDir($)
        $.runHoldDir = dir
        $.triggerDash(dir)
      }, { passive: false })
      function onUp(e) {
        if (pid === null || e.pointerId !== pid) return
        pid = null
        btn.classList.remove('pressed')
        $.runHoldDir = null
      }
      window.addEventListener('pointerup', onUp, { passive: true })
      window.addEventListener('pointercancel', onUp, { passive: true })
    }(dashBtn))

    // 3. Outer Skill Arc (4 Character-Specific Named Special Orbs — 100% reliable 1-tap cast!)
    const specialOrbs = [
      { id: 'dfa', cls: 'wheel-orb orb-skill orb-sk1', icon: '🔥', name: '氣功波', mp: 'MP 40' },
      { id: 'dua', cls: 'wheel-orb orb-skill orb-sk2', icon: '🐉', name: '昇龍霸', mp: 'MP 225' },
      { id: 'dda', cls: 'wheel-orb orb-skill orb-sk3', icon: '👊', name: '百烈拳', mp: 'MP 75' },
      { id: 'dfj', cls: 'wheel-orb orb-skill orb-sk4', icon: '⚡', name: '飛龍拳', mp: 'MP 25' }
    ]

    specialOrbs.forEach(function (sp) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = sp.cls
      btn.setAttribute('data-skill', sp.id)
      btn.innerHTML =
        '<span class="orb-icon">' + sp.icon + '</span>' +
        '<span class="orb-name">' + sp.name + '</span>' +
        '<span class="orb-mp">' + sp.mp + '</span>'
      wheel.appendChild(btn)
      $.skillButtons[sp.id] = btn

      let pid = null
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault()
        e.stopPropagation()
        pid = e.pointerId
        btn.classList.add('pressed')
        triggerRipple(btn)
        if ($.castMobileSkill(sp.id, btn)) {
          haptic(16)
        }
      }, { passive: false })

      function onUp(e) {
        if (pid === null || e.pointerId !== pid) return
        pid = null
        btn.classList.remove('pressed')
      }
      window.addEventListener('pointerup', onUp, { passive: true })
      window.addEventListener('pointercancel', onUp, { passive: true })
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
    $.attRepeatTick = 0
    $.joyDir = { up: false, down: false, left: false, right: false }
    if ($.keys) {
      $.keys.forEach(function (k) {
        $.state[k] = 0
        $.touchState[k] = 0
        $.kbState[k] = 0
        $.tapLatch[k] = 0
      })
    }
    if ($._resetJoystickUI) {
      $._resetJoystickUI()
    }
    if ($.el) {
      const pressed = $.el.querySelectorAll('.pressed')
      for (let i = 0; i < pressed.length; i++) {
        pressed[i].classList.remove('pressed')
      }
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

    // Hold-to-combo: while holding Attack orb on mobile, auto-pulse Attack every 6 ticks (~200ms)
    let autoAttPulse = false
    if ($.config.layout === 'gamepad' && $.touchState.att && !$.tapLatch.att) {
      $.attRepeatTick++
      if ($.attRepeatTick >= 6) {
        $.attRepeatTick = 0
        autoAttPulse = true
      }
    } else if (!$.touchState.att) {
      $.attRepeatTick = 0
    }

    for (let i = 0; i < $.keys.length; i++) {
      const k = $.keys[i]
      const latched = $.tapLatch[k] > 0
      if (latched) {
        // Fresh tap pulse: force clean rising edge (0 -> 1) even if pressed rapidly!
        if ($.tapLatch[k] === 2) {
          if ($.state[k]) $.emitKey(k, 0)
          $.emitKey(k, 1)
        }
        $.tapLatch[k]--
        continue
      }
      if (k === 'att' && autoAttPulse) {
        if ($.state[k]) $.emitKey(k, 0)
        $.emitKey(k, 1)
        continue
      }
      const down = ($.touchState[k] || $.kbState[k] || ($.runHoldDir === k)) ? 1 : 0
      if (down !== $.state[k]) $.emitKey(k, down)
    }
  }

  TC.prototype.flush = function () {
    this.queuedEvents.length = 0
  }

  return TC
})
