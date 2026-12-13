/*\
 * modern-fx.js
 * Modern Visual Effects, Character Elemental Auras, Floating Damage Numbers,
 * Combo Counter, Enemy HP Bars, Stage Atmospheric Weather/Neon Cyber Arena,
 * and Character-Specific EX Awakening Ultimates for LF2 Mobile.
\*/
define([], function () {
  // Character elemental visual themes & EX Ultimate definitions
  const CHAR_FX = {
    11: { color: '#38bdf8', glow: '#fbbf24', ultName: '蒼龍破空', ultIcon: '🐉', style: 'dragon', dmg: 185, heal: 70 },
    10: { color: '#34d399', glow: '#a7f3d0', ultName: '猛虎亂舞', ultIcon: '🐯', style: 'wind',   dmg: 180, heal: 40 },
    9:  { color: '#60a5fa', glow: '#93c5fd', ultName: '星辰追擊', ultIcon: '💫', style: 'plasma', dmg: 175, heal: 40 },
    8:  { color: '#22d3ee', glow: '#cffafe', ultName: '絕對零度', ultIcon: '❄️', style: 'ice',    dmg: 190, freeze: true },
    7:  { color: '#f97316', glow: '#fde047', ultName: '煉獄焚天', ultIcon: '🌋', style: 'fire',   dmg: 210 },
    6:  { color: '#facc15', glow: '#fef08a', ultName: '雷霆裁決', ultIcon: '⚡', style: 'thunder',dmg: 195, heal: 50 },
    5:  { color: '#c084fc', glow: '#f0abfc', ultName: '影分身斬', ultIcon: '🌑', style: 'shadow', dmg: 185 },
    4:  { color: '#4ade80', glow: '#bef264', ultName: '箭雨風暴', ultIcon: '🏹', style: 'arrow',  dmg: 180 },
    2:  { color: '#a855f7', glow: '#e9d5ff', ultName: '聖光審判', ultIcon: '✨', style: 'holy',   dmg: 155, heal: 160 },
    1:  { color: '#fb7185', glow: '#fda4af', ultName: '劍氣無雙', ultIcon: '⚔️', style: 'slash',  dmg: 200 },
    30: { color: '#fb923c', glow: '#fed7aa', ultName: '狂暴亂擊', ultIcon: '💥', style: 'fire',    dmg: 160 },
    50: { color: '#22d3ee', glow: '#f43f5e', ultName: '末日災變', ultIcon: '☄️', style: 'firzen',  dmg: 240, freeze: true, heal: 60 },
    51: { color: '#c084fc', glow: '#e879f9', ultName: '暗黑審判', ultIcon: '😈', style: 'shadow',  dmg: 235, heal: 90 },
    52: { color: '#facc15', glow: '#38bdf8', ultName: '鳳凰降臨', ultIcon: '👑', style: 'thunder', dmg: 230, heal: 80 },
    53: { color: '#fbbf24', glow: '#38bdf8', ultName: '蒼龍覺醒', ultIcon: '⚡', style: 'dragon',  dmg: 225, heal: 75 },
    54: { color: '#f43f5e', glow: '#fb923c', ultName: '紅蓮千刃', ultIcon: '🔥', style: 'slash',   dmg: 230 }
  }

  // Stage atmospheric themes (Stage 1..6)
  const STAGE_THEMES = {
    1: { type: 'forest',  tint: 'rgba(254, 240, 138, 0.05)', particleColor: '#bef264', count: 18 },
    2: { type: 'prison',  tint: 'rgba(30, 58, 138, 0.12)',   particleColor: '#fb923c', count: 16 },
    3: { type: 'island',  tint: 'rgba(56, 189, 248, 0.08)',  particleColor: '#e0f2fe', count: 20 },
    4: { type: 'wall',    tint: 'rgba(234, 88, 12, 0.10)',   particleColor: '#fde68a', count: 20 },
    5: { type: 'tower',   tint: 'rgba(153, 27, 27, 0.14)',   particleColor: '#f87171', count: 24 },
    6: { type: 'cyber',   tint: 'rgba(14, 165, 233, 0.10)',  particleColor: '#22d3ee', count: 32 }
  }

  function ModernFX(match, options) {
    this.match = match
    this.stageId = (options && options.stageId) || 1
    this.theme = STAGE_THEMES[this.stageId] || STAGE_THEMES[1]
    this.particles = []
    this.shockwaves = []
    this.damageNumbers = []
    this.ambient = []
    this.prevHp = {} // uid -> last observed hp
    this.combo = 0
    this.comboTimer = 0
    this.exGauge = 55 // start partially charged so player can experience EX Ultimate fast!
    this.shakeTime = 0
    this.shakeAmp = 0
    this.ultFlashTimer = 0
    this.ultBannerText = ''
    this.ultBannerColor = '#facc15'
    this.tick = 0

    this.initAmbient()
  }

  ModernFX.CHAR_FX = CHAR_FX

  ModernFX.prototype.initAmbient = function () {
    this.ambient = []
    const count = this.theme.count || 18
    for (let i = 0; i < count; i++) {
      this.ambient.push({
        x: Math.random() * 820,
        y: 128 + Math.random() * 410,
        vx: (this.theme.type === 'cyber' ? -0.4 : -0.8 - Math.random() * 1.1),
        vy: (this.theme.type === 'cyber' ? 3.5 + Math.random() * 3.5 : 0.35 + Math.random() * 0.9),
        size: this.theme.type === 'cyber' ? (1.5 + Math.random() * 1.5) : (2 + Math.random() * 3),
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.5
      })
    }
  }

  ModernFX.prototype.getCharFx = function (charId) {
    return CHAR_FX[charId] || CHAR_FX[11]
  }

  ModernFX.prototype.addShake = function (frames, amp) {
    this.shakeTime = Math.max(this.shakeTime, frames)
    this.shakeAmp = Math.max(this.shakeAmp, amp)
  }

  ModernFX.prototype.spawnBurst = function (x, y, z, color, count, speed) {
    const n = count || 10
    const spd = speed || 5
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5
      const s = spd * (0.45 + Math.random() * 0.85)
      this.particles.push({
        x: x,
        y: y,
        z: z,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 1.5,
        color: color,
        size: 2.5 + Math.random() * 3.5,
        life: 14 + Math.floor(Math.random() * 14),
        maxLife: 28,
        gravity: 0.22
      })
    }
  }

  ModernFX.prototype.spawnShockwave = function (x, z, color, maxR, lineWidth) {
    this.shockwaves.push({
      x: x,
      z: z,
      r: 12,
      maxR: maxR || 120,
      color: color || '#fbbf24',
      lw: lineWidth || 4,
      life: 18,
      maxLife: 18
    })
  }

  ModernFX.prototype.spawnDamageNumber = function (x, y, z, amount, isCrit, isPlayerHit, customLabel) {
    this.damageNumbers.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y - 55,
      z: z,
      text: customLabel || ((isCrit ? 'CRIT ' : '') + '-' + Math.round(amount)),
      color: isPlayerHit ? '#f87171' : (isCrit ? '#fde047' : '#ffffff'),
      scale: isCrit ? 1.3 : 1.0,
      life: 32,
      maxLife: 32
    })
  }

  ModernFX.prototype.canUseUltimate = function () {
    return this.exGauge >= 100
  }

  ModernFX.prototype.triggerUltimate = function () {
    const $ = this
    const player = $.match.human_player
    if (!player || !player.health || player.health.hp <= 0) return false
    if ($.exGauge < 100) return false

    const fx = $.getCharFx(player.id)
    $.exGauge = 0
    $.ultFlashTimer = 34
    $.ultBannerText = fx.ultIcon + ' EX 奧義・' + fx.ultName + '!!'
    $.ultBannerColor = fx.color
    $.addShake(22, 7)

    // Brief super-armor & full visual aura on player
    player.effect.super = true
    player.effect.blink = true
    player.effect.timein = 0
    player.effect.timeout = 45
    if (fx.heal) {
      player.health.hp_bound = Math.min(player.health.hp_full, player.health.hp_bound + fx.heal)
      player.health.hp = Math.min(player.health.hp_bound, player.health.hp + fx.heal)
      player.effect.heal = Math.min(120, (player.effect.heal || 0) + fx.heal)
    }

    // Play dramatic LF2 sound effect
    if ($.match.sound) {
      $.match.sound.play('1/064')
      $.match.sound.play('1/m_ok')
    }

    // Visual shockwaves & bursts at player
    $.spawnShockwave(player.ps.x, player.ps.z, fx.color, 260, 7)
    $.spawnShockwave(player.ps.x, player.ps.z, fx.glow, 180, 4)
    $.spawnBurst(player.ps.x, player.ps.y - 35, player.ps.z, fx.color, 26, 9)
    $.spawnBurst(player.ps.x, player.ps.y - 35, player.ps.z, fx.glow, 18, 6.5)

    // Strike all enemies within generous AoE range
    let hitCount = 0
    for (const uid in $.match.character) {
      const target = $.match.character[uid]
      if (!target || target === player || target.team === player.team) continue
      if (!target.health || target.health.hp <= 0) continue

      const dx = target.ps.x - player.ps.x
      const dz = target.ps.z - player.ps.z
      const dist = Math.hypot(dx, dz * 1.4)
      if (dist <= 340) {
        hitCount++
        const dmg = fx.dmg + Math.floor(Math.random() * 25)
        target.health.hp = Math.max(0, target.health.hp - dmg)
        target.health.hp_bound = Math.max(target.health.hp, target.health.hp_bound - Math.round(dmg * 0.7))
        // Knock enemies back dramatically
        const dir = dx >= 0 ? 1 : -1
        target.ps.vx = dir * (fx.freeze ? 3 : 10)
        target.ps.vy = fx.freeze ? -4 : -9.5
        if (target.health.hp <= 0 && target.trans) {
          target.trans.frame(180, 20)
        } else if (target.trans) {
          target.trans.frame(fx.freeze ? 200 : 180, 15)
        }
        $.prevHp[uid] = target.health.hp
        $.spawnBurst(target.ps.x, target.ps.y - 35, target.ps.z, fx.color, 16, 7)
        $.spawnShockwave(target.ps.x, target.ps.z, fx.glow, 85, 3)
        $.spawnDamageNumber(target.ps.x, target.ps.y, target.ps.z, dmg, true, false, fx.ultIcon + ' -' + dmg)
        if (player.stat) player.stat.attack += dmg
      }
    }

    if (hitCount > 0) {
      $.combo += hitCount * 2
      $.comboTimer = 95
    }
    return true
  }

  ModernFX.prototype.TU = function () {
    const $ = this
    $.tick++
    if ($.shakeTime > 0) $.shakeTime--
    if ($.ultFlashTimer > 0) $.ultFlashTimer--
    if ($.comboTimer > 0) {
      $.comboTimer--
      if ($.comboTimer === 0) $.combo = 0
    }

    // Passive slow EX regeneration
    if ($.tick % 9 === 0 && $.exGauge < 100) {
      $.exGauge = Math.min(100, $.exGauge + 1)
    }

    const player = $.match.human_player

    // Inspect all characters for HP drops (hit detection) & elemental aura particles
    for (const uid in $.match.character) {
      const ch = $.match.character[uid]
      if (!ch || !ch.health || !ch.ps) continue

      const curHp = ch.health.hp
      if ($.prevHp[uid] !== undefined && curHp < $.prevHp[uid]) {
        const lost = $.prevHp[uid] - curHp
        if (lost >= 4) {
          const isPlayerHit = (player && ch === player)
          const isCrit = lost >= 45
          const attackerFx = player ? $.getCharFx(player.id) : CHAR_FX[11]
          $.spawnDamageNumber(ch.ps.x, ch.ps.y, ch.ps.z, lost, isCrit, isPlayerHit)
          $.spawnBurst(ch.ps.x, ch.ps.y - 34, ch.ps.z, isPlayerHit ? '#f87171' : attackerFx.glow, isCrit ? 12 : 7, isCrit ? 6 : 4)
          if (isCrit) {
            $.spawnShockwave(ch.ps.x, ch.ps.z, attackerFx.color, 64, 2.5)
            $.addShake(6, 3.5)
          } else {
            $.addShake(3, 1.8)
          }

          if (!isPlayerHit) {
            $.combo++
            $.comboTimer = 80
            $.exGauge = Math.min(100, $.exGauge + Math.min(14, Math.max(4, Math.round(lost / 8))))
          } else {
            $.exGauge = Math.min(100, $.exGauge + Math.min(10, Math.max(2, Math.round(lost / 12))))
          }
        }
      }
      $.prevHp[uid] = curHp

      // Elemental character aura & running trails
      if (curHp > 0 && (ch === player || ch.team === 1 || (ch.health.hp_full >= 440))) {
        const fx = $.getCharFx(ch.id)
        const speed = Math.abs(ch.ps.vx || 0)
        if ((speed > 3.5 && $.tick % 2 === 0) || $.tick % 6 === 0) {
          $.particles.push({
            x: ch.ps.x + (Math.random() - 0.5) * 26,
            y: ch.ps.y - 4 - Math.random() * 44,
            z: ch.ps.z,
            vx: -(ch.ps.vx || 0) * 0.15 + (Math.random() - 0.5) * 0.7,
            vy: -0.7 - Math.random() * 1.0,
            color: ($.tick % 2 === 0) ? fx.color : fx.glow,
            size: speed > 4 ? 3.2 : 2.2,
            life: 16,
            maxLife: 16,
            gravity: -0.02
          })
        }
      }
    }

    // Update burst particles
    for (let i = $.particles.length - 1; i >= 0; i--) {
      const p = $.particles[i]
      p.x += p.vx
      p.y += p.vy
      p.vy += p.gravity
      p.life--
      if (p.life <= 0) $.particles.splice(i, 1)
    }

    // Update shockwaves
    for (let i = $.shockwaves.length - 1; i >= 0; i--) {
      const s = $.shockwaves[i]
      s.r += (s.maxR - s.r) * 0.28
      s.life--
      if (s.life <= 0) $.shockwaves.splice(i, 1)
    }

    // Update floating damage numbers
    for (let i = $.damageNumbers.length - 1; i >= 0; i--) {
      const d = $.damageNumbers[i]
      d.y -= 1.35
      d.life--
      if (d.life <= 0) $.damageNumbers.splice(i, 1)
    }

    // Update ambient background particles
    for (let i = 0; i < $.ambient.length; i++) {
      const a = $.ambient[i]
      a.x += a.vx
      a.y += a.vy
      a.phase += 0.08
      if (a.x < -10) a.x = 810
      if (a.y > 545) {
        a.y = 128
        a.x = Math.random() * 800
      }
    }
  }

  // Render modern cyber arena backdrop overlay (for Stage 6) + atmospheric lighting + character auras/bars/damage/combo
  ModernFX.prototype.renderOverlay = function (ctx, offX, offY, interpCamX, alpha) {
    const $ = this
    if (!ctx || !$.match.background) return
    const camX = (typeof interpCamX === 'number') ? interpCamX : ($.match.background.camerax || 0)
    const aFrac = (typeof alpha === 'number') ? alpha : 1
    const ox = offX || 0
    const oy = offY || 0

    ctx.save()

    // Apply micro screen shake visually to our FX layer
    if ($.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * $.shakeAmp
      const sy = (Math.random() - 0.5) * $.shakeAmp
      ctx.translate(sx, sy)
    }

    // 1. Stage 6: Modern Neon Cyber Arena procedural sky/grid lighting accent
    if ($.theme.type === 'cyber') {
      ctx.save()
      // Deep neon-night glaze over the stage arena (below top 128px status panel)
      const grad = ctx.createLinearGradient(0, 128, 0, 550)
      grad.addColorStop(0, 'rgba(15, 23, 62, 0.52)')
      grad.addColorStop(0.52, 'rgba(88, 28, 135, 0.34)')
      grad.addColorStop(1, 'rgba(6, 182, 212, 0.24)')
      ctx.fillStyle = grad
      ctx.fillRect(ox, 128 + oy, 794, 422)

      // Animated neon perspective floor grid lines
      const zTop = $.match.background.zboundary[0]
      const zBot = $.match.background.zboundary[1]

      // Subtle futuristic neon skyline silhouettes along the horizon
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)'
      const skyStep = 72
      const skyOff = -((camX * 0.25) % skyStep)
      for (let i = -1; i < 14; i++) {
        const bx = skyOff + i * skyStep + ox
        const bh = 34 + ((Math.abs(i * 37 + 13) % 5) * 16)
        ctx.fillRect(bx, zTop - bh + oy, 46, bh)
        ctx.fillStyle = (i % 2 === 0) ? 'rgba(34, 211, 238, 0.42)' : 'rgba(232, 121, 249, 0.38)'
        ctx.fillRect(bx, zTop - bh + oy, 46, 2)
        ctx.fillStyle = 'rgba(15, 23, 42, 0.34)'
      }

      // Glowing neon horizon rail
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(ox, zTop + oy)
      ctx.lineTo(ox + 794, zTop + oy)
      ctx.stroke()

      ctx.strokeStyle = 'rgba(34, 211, 238, 0.28)'
      ctx.lineWidth = 1
      for (let g = 1; g <= 5; g++) {
        const gy = zTop + ((zBot - zTop) * g) / 5 + oy
        ctx.beginPath()
        ctx.moveTo(ox, gy)
        ctx.lineTo(ox + 794, gy)
        ctx.stroke()
      }
      const gridStep = 80
      const startX = -(camX % gridStep)
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.24)'
      for (let gx = startX; gx < 820; gx += gridStep) {
        ctx.beginPath()
        ctx.moveTo(gx + ox, zTop + oy)
        ctx.lineTo(gx - 35 + ox, zBot + oy)
        ctx.stroke()
      }
      ctx.restore()
    } else if ($.theme.tint) {
      ctx.fillStyle = $.theme.tint
      ctx.fillRect(ox, 128 + oy, 794, 422)
    }

    // 2. Ground elemental glow rings & Floating Enemy HP bars (sub-frame interpolated!)
    const player = $.match.human_player
    for (const uid in $.match.character) {
      const ch = $.match.character[uid]
      if (!ch || !ch.health || ch.health.hp <= 0 || !ch.ps) continue
      let cx = ch.ps.x
      let cy = ch.ps.y
      let cz = ch.ps.z
      if (ch._interp && Math.abs(cx - ch._interp.x) < 85 && Math.abs(cz - ch._interp.z) < 85) {
        cx = ch._interp.x + (cx - ch._interp.x) * aFrac
        cy = ch._interp.y + (cy - ch._interp.y) * aFrac
        cz = ch._interp.z + (cz - ch._interp.z) * aFrac
      }
      const sx = cx - camX + ox
      const sz = cz + oy
      const sy = cz + cy + oy
      if (sx < -60 || sx > 860) continue

      // Subtle glowing feet ring under player (instant visual clarity in chaotic fights!)
      if (ch === player) {
        const fx = $.getCharFx(ch.id)
        const pulse = 20 + Math.sin(($.tick + aFrac) * 0.16) * 2.5
        ctx.strokeStyle = $.exGauge >= 100 ? '#facc15' : fx.color
        ctx.lineWidth = $.exGauge >= 100 ? 2.6 : 1.8
        ctx.globalAlpha = 0.72
        ctx.beginPath()
        ctx.ellipse(sx, sz + 2, pulse, 7, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.globalAlpha = 1
      } else if (ch.team !== 1) {
        // Floating Modern Enemy HP bar right above each enemy's head!
        const isBoss = ch.health.hp_full >= 420
        const barW = isBoss ? 56 : 38
        const barH = isBoss ? 6 : 4
        const bx = sx - barW / 2
        const by = sy - 78
        const pct = Math.max(0, Math.min(1, ch.health.hp / ch.health.hp_full))
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)'
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2)
        ctx.fillStyle = isBoss ? '#f59e0b' : '#ef4444'
        ctx.fillRect(bx, by, Math.round(barW * pct), barH)
      }
    }

    // 3. Shockwave rings
    for (let i = 0; i < $.shockwaves.length; i++) {
      const s = $.shockwaves[i]
      const sx = s.x - camX + ox
      const sz = s.z + oy
      const rSmooth = s.r + (s.maxR - s.r) * 0.28 * aFrac
      ctx.save()
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife)
      ctx.strokeStyle = s.color
      ctx.lineWidth = s.lw
      ctx.beginPath()
      ctx.ellipse(sx, sz, rSmooth, rSmooth * 0.36, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    // 4. Elemental / Hit Burst Particles (smooth sub-frame extrapolated)
    for (let i = 0; i < $.particles.length; i++) {
      const p = $.particles[i]
      const px = (p.x + p.vx * aFrac) - camX + ox
      const py = p.z + (p.y + p.vy * aFrac) + oy
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife)
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(px, py, p.size, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    // 5. Ambient Stage Particles (forest leaves / embers / cyber rain)
    ctx.fillStyle = $.theme.particleColor
    ctx.strokeStyle = $.theme.particleColor
    for (let i = 0; i < $.ambient.length; i++) {
      const a = $.ambient[i]
      const ax = a.x + a.vx * aFrac
      const ay = a.y + a.vy * aFrac
      ctx.globalAlpha = a.alpha
      if ($.theme.type === 'cyber') {
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(ax + ox, ay + oy)
        ctx.lineTo(ax + a.vx * 2 + ox, ay + 10 + oy)
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.arc(ax + Math.sin(a.phase) * 3 + ox, ay + oy, a.size, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1

    // 6. Floating Damage Numbers (smooth sub-frame float)
    for (let i = 0; i < $.damageNumbers.length; i++) {
      const d = $.damageNumbers[i]
      const dx = d.x - camX + ox
      const dy = d.z + (d.y - 1.35 * aFrac) + oy
      ctx.globalAlpha = Math.min(1, d.life / 12)
      const fsize = Math.round(14 * d.scale)
      ctx.font = '900 ' + fsize + 'px Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.lineWidth = 3.5
      ctx.strokeStyle = 'rgba(0,0,0,0.85)'
      ctx.strokeText(d.text, dx, dy)
      ctx.fillStyle = d.color
      ctx.fillText(d.text, dx, dy)
    }
    ctx.globalAlpha = 1

    // 7. Combo Counter Overlay (Top-Right of gameplay canvas)
    if ($.combo >= 2) {
      const rank = $.combo >= 15 ? 'SSS' : ($.combo >= 10 ? 'SS' : ($.combo >= 6 ? 'S' : ($.combo >= 4 ? 'A' : 'B')))
      const rankColor = $.combo >= 10 ? '#facc15' : ($.combo >= 6 ? '#fb923c' : '#38bdf8')
      ctx.save()
      ctx.textAlign = 'right'
      ctx.font = '900 28px Arial, sans-serif'
      ctx.lineWidth = 4
      ctx.strokeStyle = 'rgba(0,0,0,0.85)'
      ctx.strokeText($.combo + ' HIT!', ox + 772, 168 + oy)
      ctx.fillStyle = rankColor
      ctx.fillText($.combo + ' HIT!', ox + 772, 168 + oy)

      ctx.font = '900 13px Arial, sans-serif'
      ctx.strokeText('STYLE ' + rank, ox + 772, 186 + oy)
      ctx.fillStyle = '#ffffff'
      ctx.fillText('STYLE ' + rank, ox + 772, 186 + oy)
      ctx.restore()
    }

    // 8. EX Awakening Cinematic Flash & Cut-In Banner
    if ($.ultFlashTimer > 0) {
      const flashAlpha = Math.min(0.45, ($.ultFlashTimer / 34) * 0.55)
      ctx.fillStyle = $.ultBannerColor
      ctx.globalAlpha = flashAlpha
      ctx.fillRect(ox, 128 + oy, 794, 422)
      ctx.globalAlpha = 1

      // Dramatic anime cut-in stripe
      const bandY = 270 + oy
      ctx.fillStyle = 'rgba(7, 11, 24, 0.88)'
      ctx.fillRect(ox, bandY - 26, 794, 52)
      ctx.fillStyle = $.ultBannerColor
      ctx.fillRect(ox, bandY - 28, 794, 3)
      ctx.fillRect(ox, bandY + 25, 794, 3)

      ctx.font = '900 24px "PingFang TC", "Noto Sans TC", Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fef08a'
      ctx.fillText($.ultBannerText, ox + 397, bandY + 8)
    }

    ctx.restore()
  }

  return ModernFX
})
