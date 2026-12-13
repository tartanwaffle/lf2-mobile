/*\
 * stagemode.js
 * Authentic LF2 Stage Mode (闖關模式) engine for LF2 Mobile
 * - 5 Stages across classic LF2 backgrounds
 * - Wave progression with horizontal arena lock & flashing "GO >>" advance indicator
 * - Weapon drops (stick, hoe, stone, wooden box, ice sword)
 * - Custom rendered Milk (+HP) & Beer (+MP) healing pickups on the battlefield
 * - Boss HP bar, wave HUD, Stage Clear / Continue / Retry lifecycle
\*/
define(['LF/global'], function (Global) {
  const SCREEN_W = Global.application.window.width

  // 5 Classic LF2 Stages using LF2_19 backgrounds & characters
  const STAGES = [
    {
      id: 1,
      code: '1-1',
      name: '獅子森林',
      enName: 'Lion Forest',
      bgId: 2, // width 3200
      desc: '森林山賊與路易斯鎮守的第一道防線',
      bossName: 'Louis (盔甲騎士)',
      waves: [
        {
          triggerX: 0,
          zoneMin: 0,
          zoneMax: 1050,
          weapons: [100, 150],
          enemies: [
            { id: 30, hp: 180, ai: 3, name: 'Bandit' },
            { id: 30, hp: 180, ai: 3, name: 'Bandit' },
            { id: 30, hp: 200, ai: 2, name: 'Bandit' }
          ]
        },
        {
          triggerX: 1120,
          zoneMin: 750,
          zoneMax: 1820,
          weapons: [100, 101, 151],
          dropMilk: true,
          enemies: [
            { id: 30, hp: 200, ai: 3, name: 'Bandit' },
            { id: 30, hp: 220, ai: 2, name: 'Bandit' },
            { id: 1, hp: 320, ai: 2, name: 'Deep' }
          ]
        },
        {
          triggerX: 1920,
          zoneMin: 1500,
          zoneMax: 2550,
          weapons: [101, 150],
          dropBeer: true,
          enemies: [
            { id: 30, hp: 220, ai: 2, name: 'Bandit' },
            { id: 4, hp: 300, ai: 2, name: 'Henry' },
            { id: 2, hp: 300, ai: 2, name: 'John' }
          ]
        },
        {
          triggerX: 2580,
          zoneMin: 2200,
          zoneMax: 3200,
          isBoss: true,
          weapons: [100, 150, 151],
          dropMilk: true,
          dropBeer: true,
          enemies: [
            { id: 30, hp: 220, ai: 2, name: 'Bandit' },
            { id: 30, hp: 220, ai: 2, name: 'Bandit' },
            { id: 6, hp: 520, ai: 1, name: 'BOSS Louis', isBoss: true }
          ]
        }
      ]
    },
    {
      id: 2,
      code: '2-1',
      name: '赤柱監獄',
      enName: 'Stanley Prison',
      bgId: 3, // width 2400
      desc: '險惡監獄暴動，火人 Firen 壓軸登場',
      bossName: 'Firen (烈焰法師)',
      waves: [
        {
          triggerX: 0,
          zoneMin: 0,
          zoneMax: 900,
          weapons: [100, 151],
          enemies: [
            { id: 30, hp: 210, ai: 3, name: 'Bandit' },
            { id: 30, hp: 210, ai: 2, name: 'Bandit' },
            { id: 9, hp: 300, ai: 2, name: 'Dennis' }
          ]
        },
        {
          triggerX: 950,
          zoneMin: 550,
          zoneMax: 1550,
          weapons: [101, 150],
          dropMilk: true,
          enemies: [
            { id: 5, hp: 300, ai: 4, name: 'Rudolf' },
            { id: 10, hp: 330, ai: 2, name: 'Woody' },
            { id: 30, hp: 220, ai: 2, name: 'Bandit' }
          ]
        },
        {
          triggerX: 1600,
          zoneMin: 1200,
          zoneMax: 2400,
          isBoss: true,
          weapons: [100, 101, 150],
          dropMilk: true,
          dropBeer: true,
          enemies: [
            { id: 1, hp: 340, ai: 2, name: 'Deep' },
            { id: 30, hp: 230, ai: 2, name: 'Bandit' },
            { id: 7, hp: 560, ai: 1, name: 'BOSS Firen', isBoss: true }
          ]
        }
      ]
    },
    {
      id: 3,
      code: '3-1',
      name: '皇后島',
      enName: "Queen's Island",
      bgId: 6, // width 2400
      desc: '海岸激戰，冰與火的雙重考驗',
      bossName: 'Freeze & Firen (冰火雙煞)',
      waves: [
        {
          triggerX: 0,
          zoneMin: 0,
          zoneMax: 920,
          weapons: [100, 213],
          enemies: [
            { id: 30, hp: 220, ai: 2, name: 'Bandit' },
            { id: 2, hp: 320, ai: 2, name: 'John' },
            { id: 4, hp: 320, ai: 2, name: 'Henry' }
          ]
        },
        {
          triggerX: 960,
          zoneMin: 550,
          zoneMax: 1580,
          weapons: [150, 213],
          dropMilk: true,
          dropBeer: true,
          enemies: [
            { id: 8, hp: 360, ai: 2, name: 'Freeze' },
            { id: 9, hp: 340, ai: 2, name: 'Dennis' },
            { id: 30, hp: 240, ai: 2, name: 'Bandit' }
          ]
        },
        {
          triggerX: 1620,
          zoneMin: 1200,
          zoneMax: 2400,
          isBoss: true,
          weapons: [101, 213, 151],
          dropMilk: true,
          dropBeer: true,
          enemies: [
            { id: 8, hp: 460, ai: 1, name: 'BOSS Freeze', isBoss: true },
            { id: 7, hp: 460, ai: 1, name: 'BOSS Firen', isBoss: true }
          ]
        }
      ]
    },
    {
      id: 4,
      code: '4-1',
      name: '萬里長城',
      enName: 'The Great Wall',
      bgId: 5, // width 2400
      desc: '精銳武者集結長城，迎戰黃金猛攻',
      bossName: 'Louis & Davis (雙強聯手)',
      waves: [
        {
          triggerX: 0,
          zoneMin: 0,
          zoneMax: 920,
          weapons: [100, 101],
          enemies: [
            { id: 1, hp: 330, ai: 2, name: 'Deep' },
            { id: 5, hp: 320, ai: 4, name: 'Rudolf' },
            { id: 30, hp: 250, ai: 2, name: 'Bandit' }
          ]
        },
        {
          triggerX: 960,
          zoneMin: 550,
          zoneMax: 1580,
          weapons: [150, 151],
          dropMilk: true,
          dropBeer: true,
          enemies: [
            { id: 10, hp: 380, ai: 1, name: 'Woody' },
            { id: 4, hp: 340, ai: 1, name: 'Henry' },
            { id: 2, hp: 340, ai: 2, name: 'John' }
          ]
        },
        {
          triggerX: 1620,
          zoneMin: 1200,
          zoneMax: 2400,
          isBoss: true,
          weapons: [101, 213, 150],
          dropMilk: true,
          dropBeer: true,
          enemies: [
            { id: 6, hp: 520, ai: 1, name: 'BOSS Louis', isBoss: true },
            { id: 11, hp: 480, ai: 1, name: 'BOSS Davis', isBoss: true }
          ]
        }
      ]
    },
    {
      id: 5,
      code: '5-1',
      name: '禁忌之塔',
      enName: 'Forbidden Tower',
      bgId: 7, // width 2400
      desc: '最終決戰！突破高塔全明星頭目陣容',
      bossName: '終極聯盟 (Firen / Freeze / Louis)',
      waves: [
        {
          triggerX: 0,
          zoneMin: 0,
          zoneMax: 920,
          weapons: [101, 213],
          enemies: [
            { id: 1, hp: 360, ai: 1, name: 'Deep' },
            { id: 5, hp: 360, ai: 4, name: 'Rudolf' },
            { id: 9, hp: 360, ai: 1, name: 'Dennis' }
          ]
        },
        {
          triggerX: 960,
          zoneMin: 550,
          zoneMax: 1580,
          weapons: [150, 213],
          dropMilk: true,
          dropBeer: true,
          enemies: [
            { id: 10, hp: 400, ai: 1, name: 'Woody' },
            { id: 11, hp: 400, ai: 1, name: 'Davis' },
            { id: 2, hp: 380, ai: 1, name: 'John' }
          ]
        },
        {
          triggerX: 1620,
          zoneMin: 1200,
          zoneMax: 2400,
          isBoss: true,
          weapons: [101, 213, 151],
          dropMilk: true,
          dropBeer: true,
          enemies: [
            { id: 7, hp: 460, ai: 1, name: 'BOSS Firen', isBoss: true },
            { id: 8, hp: 460, ai: 1, name: 'BOSS Freeze', isBoss: true },
            { id: 6, hp: 560, ai: 1, name: 'BOSS Louis', isBoss: true }
          ]
        }
      ]
    },
    {
      id: 6,
      code: '6-1',
      name: '賽博競技場',
      enName: 'Neon Cyber Arena',
      bgId: 1, // CUHK width 1600 with Neon Cyber Arena FX overlay
      badge: 'NEW 霓虹現代',
      desc: '霓虹雨夜現代戰場！全明星頭目連戰與 EX 奧義對決',
      bossName: '異次元四天王 (Firen / Freeze / Louis / Davis)',
      waves: [
        {
          triggerX: 0,
          zoneMin: 0,
          zoneMax: 880,
          weapons: [213, 101],
          dropBeer: true,
          enemies: [
            { id: 5, hp: 360, ai: 4, name: 'Cyber Rudolf' },
            { id: 1, hp: 380, ai: 1, name: 'Cyber Deep' },
            { id: 4, hp: 340, ai: 1, name: 'Cyber Henry' }
          ]
        },
        {
          triggerX: 840,
          zoneMin: 420,
          zoneMax: 1280,
          weapons: [213, 150],
          dropMilk: true,
          dropBeer: true,
          enemies: [
            { id: 7, hp: 440, ai: 1, name: 'Neo Firen' },
            { id: 8, hp: 440, ai: 1, name: 'Neo Freeze' },
            { id: 10, hp: 400, ai: 1, name: 'Neo Woody' }
          ]
        },
        {
          triggerX: 1180,
          zoneMin: 800,
          zoneMax: 1600,
          isBoss: true,
          weapons: [213, 101, 151],
          dropMilk: true,
          dropBeer: true,
          enemies: [
            { id: 6, hp: 560, ai: 1, name: 'BOSS Louis', isBoss: true },
            { id: 11, hp: 520, ai: 1, name: 'BOSS Davis', isBoss: true },
            { id: 7, hp: 480, ai: 1, name: 'BOSS Firen', isBoss: true }
          ]
        }
      ]
    }
  ]

  const DIFF_SCALE = {
    easy: { hp: 0.7, dropChance: 0.55, label: '簡單 Easy' },
    normal: { hp: 1.0, dropChance: 0.42, label: '普通 Normal' },
    hard: { hp: 1.35, dropChance: 0.35, label: '困難 Hard' }
  }

  function getStageById(id) {
    for (let i = 0; i < STAGES.length; i++) {
      if (STAGES[i].id === id) return STAGES[i]
    }
    return STAGES[0]
  }

  function getPreloadInfo(stageId) {
    const st = getStageById(stageId)
    const objIds = [100, 101, 150, 151, 213]
    const aiIds = [1, 2, 3, 4]
    st.waves.forEach(function (w) {
      w.enemies.forEach(function (e) {
        if (objIds.indexOf(e.id) === -1) objIds.push(e.id)
        if (e.ai && aiIds.indexOf(e.ai) === -1) aiIds.push(e.ai)
      })
    })
    return { stage: st, objectIds: objIds, aiIds: aiIds }
  }

  function StageController(match, config) {
    this.match = match
    this.stage = getStageById(config.stageId || 1)
    this.difficulty = config.difficulty || 'normal'
    this.scale = DIFF_SCALE[this.difficulty] || DIFF_SCALE.normal
    this.onHUDUpdate = config.onHUDUpdate || function () { }
    this.onStageClear = config.onStageClear || function () { }
    this.onGameOver = config.onGameOver || function () { }

    this.waveIndex = -1
    this.state = 'init' // init | fighting | go | cleared | gameover
    this.activeEnemies = [] // { uid, isBoss, name, maxHp }
    this.pickups = [] // { type: 'milk'|'beer', x, y, z, vy, life }
    this.popups = [] // { text, color, x, y, z, life }
    this.kills = 0
    this.continuesUsed = 0
    this.stateTimer = 0
    this.goVisible = false
    this.bannerText = ''
    this.bannerTimer = 0
  }

  StageController.prototype.start = function () {
    const $ = this
    const bg = $.match.background
    const players = $.getHumanPlayers()

    bg.stage_mode = true
    bg.stage_chase_players = players
    bg.camerax = 0
    bg.scroll(0)

    // Place human player(s) and ally near the left start
    const zMid = (bg.zboundary[0] + bg.zboundary[1]) / 2
    let idx = 0
    for (const uid in $.match.character) {
      const ch = $.match.character[uid]
      if (ch.team === 1) {
        ch.set_pos(140 + idx * 70, 0, zMid + (idx % 2 === 0 ? -20 : 25))
        ch.switch_dir('right')
        idx++
      }
    }

    $.spawnWave(0)
  }

  StageController.prototype.getHumanPlayers = function () {
    const res = []
    if (this.match.human_player) {
      res.push(this.match.human_player)
    } else {
      for (const uid in this.match.character) {
        const ch = this.match.character[uid]
        if (ch.team === 1 && !ch.is_npc) res.push(ch)
      }
    }
    return res
  }

  StageController.prototype.spawnWave = function (waveIdx) {
    const $ = this
    const wave = $.stage.waves[waveIdx]
    if (!wave) return

    $.waveIndex = waveIdx
    $.state = 'fighting'
    $.goVisible = false
    $.activeEnemies = []

    const bg = $.match.background
    bg.stage_bound_min = wave.zoneMin
    bg.stage_bound_max = Math.min(wave.zoneMax, bg.width - 20)
    bg.stage_cam_min = Math.max(0, wave.zoneMin)
    bg.stage_cam_max = Math.max(0, Math.min(wave.zoneMax - SCREEN_W, bg.width - SCREEN_W))

    $.bannerText = wave.isBoss
      ? ('⚠ BOSS WAVE — ' + $.stage.bossName)
      : ('STAGE ' + $.stage.code + '  WAVE ' + (waveIdx + 1) + ' / ' + $.stage.waves.length)
    $.bannerTimer = 85

    // Spawn enemies at the right edge of the wave zone
    const zMin = bg.zboundary[0] + 18
    const zMax = bg.zboundary[1] - 18
    const spawnBaseX = Math.min(bg.stage_bound_max - 40, Math.max(bg.camerax + SCREEN_W - 60, wave.zoneMin + 560))

    const toSpawn = []
    for (let i = 0; i < wave.enemies.length; i++) {
      const e = wave.enemies[i]
      const hp = Math.max(80, Math.round(e.hp * $.scale.hp))
      const rz = wave.enemies.length > 1 ? (i / (wave.enemies.length - 1)) : 0.5
      const z = Math.round(zMin + (zMax - zMin) * rz)
      const x = Math.min(bg.stage_bound_max - 25, spawnBaseX - (i % 2) * 55)
      toSpawn.push({
        name: e.name,
        id: e.id,
        team: 2,
        controller: { type: 'AIscript', id: e.ai || 2 },
        pos: { x: x, y: 0, z: z },
        spec: {
          is_npc: true,
          dir: 'left',
          health: {
            hp: hp,
            hp_full: hp,
            hp_bound: hp
          }
        },
        _stageMeta: { isBoss: !!e.isBoss, name: e.name, maxHp: hp }
      })
    }

    // Create enemy characters immediately and record their UIDs
    const beforeUids = {}
    for (const u in $.match.character) beforeUids[u] = true

    $.match.create_characters(toSpawn, { pane: false })

    let metaIdx = 0
    for (const u in $.match.character) {
      if (!beforeUids[u]) {
        const meta = toSpawn[metaIdx] ? toSpawn[metaIdx]._stageMeta : { isBoss: false, name: 'Enemy', maxHp: 200 }
        $.activeEnemies.push({
          uid: u,
          isBoss: meta.isBoss,
          name: meta.name,
          maxHp: meta.maxHp,
          countedDead: false
        })
        metaIdx++
      }
    }

    // Drop wave weapons from the sky inside current zone
    if (wave.weapons && wave.weapons.length > 0) {
      for (let i = 0; i < wave.weapons.length; i++) {
        const wid = wave.weapons[i]
        const wx = bg.stage_bound_min + 220 + Math.floor($.match.random() * Math.max(120, (bg.stage_bound_max - bg.stage_bound_min - 320)))
        const wz = Math.round(zMin + (zMax - zMin) * (0.2 + 0.6 * $.match.random()))
        $.match.create_weapon(wid, { x: wx, y: -520 - i * 90, z: wz })
      }
    }

    // Drop wave milk/beer supplies
    if (wave.dropMilk) {
      $.spawnPickup('milk', bg.stage_bound_min + 260, Math.round((zMin + zMax) / 2) - 25)
    }
    if (wave.dropBeer) {
      $.spawnPickup('beer', bg.stage_bound_min + 330, Math.round((zMin + zMax) / 2) + 25)
    }

    $.emitHUD()
  }

  StageController.prototype.spawnPickup = function (type, x, z) {
    const bg = this.match.background
    const clampedX = Math.max(40, Math.min(bg.width - 40, x))
    const clampedZ = Math.max(bg.zboundary[0] + 15, Math.min(bg.zboundary[1] - 15, z))
    this.pickups.push({
      type: type, // 'milk' | 'beer'
      x: clampedX,
      y: -260,
      z: clampedZ,
      vy: 0,
      bob: Math.random() * Math.PI * 2,
      life: 30 * 45 // 45 seconds
    })
  }

  StageController.prototype.addPopup = function (text, color, x, y, z) {
    this.popups.push({
      text: text,
      color: color,
      x: x,
      y: y,
      z: z,
      life: 42
    })
  }

  StageController.prototype.TU = function () {
    const $ = this
    if ($.bannerTimer > 0) $.bannerTimer--

    $.updatePickups()
    $.updatePopups()

    // Check player defeat
    const humans = $.getHumanPlayers()
    let anyHumanAlive = false
    for (let i = 0; i < humans.length; i++) {
      if (humans[i] && humans[i].health && humans[i].health.hp > 0) {
        anyHumanAlive = true
        break
      }
    }

    if (!anyHumanAlive && $.state !== 'gameover' && $.state !== 'cleared') {
      $.stateTimer++
      if ($.stateTimer >= 45) {
        $.state = 'gameover'
        $.match.time.paused = true
        $.onGameOver($.getStats())
      }
      $.emitHUD()
      return
    }

    if ($.state === 'fighting') {
      let aliveCount = 0
      for (let i = 0; i < $.activeEnemies.length; i++) {
        const item = $.activeEnemies[i]
        const ch = $.match.character[item.uid]
        if (ch && ch.health && ch.health.hp > 0) {
          aliveCount++
        } else if (!item.countedDead) {
          item.countedDead = true
          $.kills++
          // Chance to drop Milk or Beer at defeated enemy position
          if (ch && ch.ps && $.match.random() < $.scale.dropChance) {
            const pType = $.match.random() < 0.62 ? 'milk' : 'beer'
            $.spawnPickup(pType, ch.ps.x, ch.ps.z)
          }
        }
      }

      if (aliveCount === 0) {
        if ($.waveIndex + 1 < $.stage.waves.length) {
          // Wave cleared! Unlock arena rightwards & show GO >>
          $.state = 'go'
          $.goVisible = true
          const nextWave = $.stage.waves[$.waveIndex + 1]
          const bg = $.match.background
          bg.stage_bound_max = Math.min(nextWave.zoneMax, bg.width - 20)
          bg.stage_cam_max = Math.max(0, Math.min(nextWave.zoneMax - SCREEN_W, bg.width - SCREEN_W))
          $.match.sound.play('1/m_ok')
          $.bannerText = 'WAVE CLEAR! 向右前進 ▶▶'
          $.bannerTimer = 75

          // Guaranteed reward drop ahead of player
          const lead = humans[0]
          if (lead && lead.ps) {
            $.spawnPickup('milk', lead.ps.x + 110, lead.ps.z)
          }
        } else {
          // Final wave cleared -> Stage Clear!
          $.state = 'cleared'
          $.goVisible = false
          $.stateTimer = 0
          $.match.sound.play('1/m_end')
          setTimeout(function () {
            if (!$.match.destroyed) {
              $.match.time.paused = true
              const stats = $.getStats()
              saveStageRank(stats.stageId, stats.rank)
              $.onStageClear(stats)
            }
          }, 1200)
        }
      }
    } else if ($.state === 'go') {
      const nextWave = $.stage.waves[$.waveIndex + 1]
      if (nextWave && humans[0] && humans[0].ps) {
        if (humans[0].ps.x >= nextWave.triggerX) {
          $.spawnWave($.waveIndex + 1)
        }
      }
    }

    if ($.match.time.t % 4 === 0) {
      $.emitHUD()
    }
  }

  StageController.prototype.updatePickups = function () {
    const $ = this
    const humans = $.getHumanPlayers()
    const allAllies = []
    for (const u in $.match.character) {
      const ch = $.match.character[u]
      if (ch.team === 1 && ch.health && ch.health.hp > 0) {
        allAllies.push(ch)
      }
    }

    for (let i = $.pickups.length - 1; i >= 0; i--) {
      const p = $.pickups[i]
      if (p.y < 0) {
        p.vy += 1.4
        p.y += p.vy
        if (p.y >= 0) {
          p.y = 0
          p.vy = 0
        }
      }
      p.bob += 0.16
      p.life--
      if (p.life <= 0) {
        $.pickups.splice(i, 1)
        continue
      }

      // Check pickup collision with human players first (then allies)
      let picked = false
      const candidates = humans.length ? humans : allAllies
      for (let j = 0; j < candidates.length; j++) {
        const ch = candidates[j]
        if (!ch || !ch.health || ch.health.hp <= 0) continue
        const dx = Math.abs(ch.ps.x - p.x)
        const dz = Math.abs(ch.ps.z - p.z)
        if (dx < 46 && dz < 30 && p.y >= -15) {
          if (p.type === 'milk') {
            const heal = 200
            ch.health.hp_bound = Math.min(ch.health.hp_full, ch.health.hp_bound + heal)
            ch.health.hp = Math.min(ch.health.hp_bound, ch.health.hp + Math.round(heal * 0.65))
            ch.effect.heal = Math.min(140, (ch.effect.heal || 0) + 90)
            $.addPopup('🥛 +200 HP', '#5eff8a', ch.ps.x, ch.ps.y - 65, ch.ps.z)
          } else {
            const mpGain = 250
            ch.health.mp = Math.min(ch.health.mp_full, ch.health.mp + mpGain)
            $.addPopup('🍺 +250 MP', '#5cd4ff', ch.ps.x, ch.ps.y - 65, ch.ps.z)
          }
          if (ch.stat) ch.stat.picking++
          $.match.sound.play('1/m_join')
          $.pickups.splice(i, 1)
          picked = true
          break
        }
      }
      if (picked) continue
    }
  }

  StageController.prototype.updatePopups = function () {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].y -= 1.2
      this.popups[i].life--
      if (this.popups[i].life <= 0) {
        this.popups.splice(i, 1)
      }
    }
  }

  // Render Milk/Beer pickups + floating heal text onto the main canvas after F.LF renders sprites
  StageController.prototype.renderOverlay = function (ctx, canvasOffsetX, bgOffsetY) {
    const $ = this
    if (!ctx || !$.match.background) return
    const camX = Math.round($.match.background.camerax || 0)
    const offX = canvasOffsetX || 0
    const offY = bgOffsetY || 0

    ctx.save()
    // Draw pickups (Milk & Beer bottles)
    for (let i = 0; i < $.pickups.length; i++) {
      const p = $.pickups[i]
      if (p.life < 90 && Math.floor(p.life / 4) % 2 === 0) continue // blink before vanish
      const sx = Math.round(p.x - camX + offX)
      const sy = Math.round(p.z + p.y + offY)
      const shadowY = Math.round(p.z + offY)
      const bobY = p.y === 0 ? Math.sin(p.bob) * 3 : 0

      // Ground shadow + glow ring
      ctx.fillStyle = 'rgba(0,0,0,0.38)'
      ctx.beginPath()
      ctx.ellipse(sx, shadowY + 2, 13, 5, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = p.type === 'milk' ? 'rgba(94,255,138,0.75)' : 'rgba(92,212,255,0.75)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.ellipse(sx, shadowY + 2, 16 + Math.sin(p.bob) * 2, 6, 0, 0, Math.PI * 2)
      ctx.stroke()

      const bx = sx - 10
      const by = sy - 30 + bobY
      if (p.type === 'milk') {
        // Classic LF2 Milk bottle (white body, blue cap & stripe)
        ctx.fillStyle = '#1b55d6'
        ctx.fillRect(bx + 5, by, 10, 5)
        ctx.fillStyle = '#f8fafc'
        ctx.fillRect(bx + 3, by + 5, 14, 21)
        ctx.fillStyle = '#3b82f6'
        ctx.fillRect(bx + 3, by + 13, 14, 7)
        ctx.strokeStyle = '#0f172a'
        ctx.lineWidth = 1.5
        ctx.strokeRect(bx + 3, by + 5, 14, 21)
        ctx.fillStyle = '#ffffff'
        ctx.font = 'bold 9px Arial'
        ctx.textAlign = 'center'
        ctx.fillText('M', sx, by + 19)
      } else {
        // Classic LF2 Beer bottle (amber glass, white foam cap)
        ctx.fillStyle = '#fef08a'
        ctx.fillRect(bx + 6, by, 8, 5)
        ctx.fillStyle = '#d97706'
        ctx.fillRect(bx + 6, by + 5, 8, 6)
        ctx.fillStyle = '#f59e0b'
        ctx.fillRect(bx + 3, by + 11, 14, 15)
        ctx.fillStyle = '#fde68a'
        ctx.fillRect(bx + 4, by + 15, 12, 6)
        ctx.strokeStyle = '#451a03'
        ctx.lineWidth = 1.5
        ctx.strokeRect(bx + 3, by + 11, 14, 15)
        ctx.fillStyle = '#78350f'
        ctx.font = 'bold 9px Arial'
        ctx.textAlign = 'center'
        ctx.fillText('B', sx, by + 21)
      }
    }

    // Floating popups
    for (let i = 0; i < $.popups.length; i++) {
      const pop = $.popups[i]
      const px = Math.round(pop.x - camX + offX)
      const py = Math.round(pop.z + pop.y + offY)
      ctx.globalAlpha = Math.min(1, pop.life / 16)
      ctx.font = 'bold 14px Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(0,0,0,0.85)'
      ctx.strokeText(pop.text, px, py)
      ctx.fillStyle = pop.color
      ctx.fillText(pop.text, px, py)
    }
    ctx.restore()
  }

  StageController.prototype.revivePlayer = function () {
    const $ = this
    const humans = $.getHumanPlayers()
    for (let i = 0; i < humans.length; i++) {
      const ch = humans[i]
      if (!ch) continue
      ch.health.hp = ch.health.hp_full
      ch.health.hp_bound = ch.health.hp_full
      ch.health.mp = ch.health.mp_full
      ch.health.fall = 0
      ch.health.bdefend = 0
      ch.effect.stuck = false
      ch.effect.oscillate = 0
      ch.effect.blink = true
      ch.effect.super = true
      ch.effect.timein = 0
      ch.effect.timeout = 90
      if (ch.ps) {
        ch.ps.y = 0
        ch.ps.vx = 0
        ch.ps.vy = 0
        ch.ps.vz = 0
      }
      if (ch.trans) {
        if (ch.trans.set_wait) ch.trans.set_wait(0, 99)
        ch.trans.frame(0, 99)
        if (ch.trans.trans) ch.trans.trans()
      }
      if (ch.combodec && ch.combodec.clear) ch.combodec.clear()
      if (ch.sp) ch.sp.show()
    }
    $.continuesUsed++
    $.stateTimer = 0
    $.state = $.activeEnemies.some(function (e) {
      const c = $.match.character[e.uid]
      return c && c.health && c.health.hp > 0
    }) ? 'fighting' : 'go'
    $.match.time.paused = false
    $.match.sound.play('1/m_ok')
    $.emitHUD()
  }

  StageController.prototype.getStats = function () {
    const dur = Math.round((this.match.time ? this.match.time.t : 0) / Global.gameplay.framerate)
    const mm = String(Math.floor(dur / 60)).padStart(2, '0')
    const ss = String(dur % 60).padStart(2, '0')
    const human = this.getHumanPlayers()[0]
    const hpPct = human ? Math.max(0, Math.round((human.health.hp / human.health.hp_full) * 100)) : 0
    let rank = 'A'
    if (this.continuesUsed === 0 && hpPct >= 70) rank = 'S'
    else if (this.continuesUsed === 0 && hpPct >= 35) rank = 'A'
    else if (this.continuesUsed <= 1) rank = 'B'
    else rank = 'C'

    return {
      stageId: this.stage.id,
      stageCode: this.stage.code,
      stageName: this.stage.name,
      hasNextStage: this.stage.id < STAGES.length,
      nextStageId: this.stage.id + 1,
      kills: this.kills,
      timeStr: mm + ':' + ss,
      hpPct: hpPct,
      continuesUsed: this.continuesUsed,
      rank: rank,
      difficulty: this.scale.label
    }
  }

  StageController.prototype.emitHUD = function () {
    const $ = this
    let alive = 0
    let bossHp = 0
    let bossMaxHp = 0
    let bossName = ''

    for (let i = 0; i < $.activeEnemies.length; i++) {
      const e = $.activeEnemies[i]
      const ch = $.match.character[e.uid]
      const hp = (ch && ch.health && ch.health.hp > 0) ? ch.health.hp : 0
      if (hp > 0) alive++
      if (e.isBoss) {
        bossHp += hp
        bossMaxHp += e.maxHp
        if (!bossName) bossName = e.name
      }
    }

    $.onHUDUpdate({
      stageCode: $.stage.code,
      stageName: $.stage.name,
      wave: $.waveIndex + 1,
      totalWaves: $.stage.waves.length,
      enemiesLeft: alive,
      kills: $.kills,
      goVisible: $.goVisible,
      bannerText: $.bannerTimer > 0 ? $.bannerText : '',
      boss: bossMaxHp > 0 ? {
        name: $.stage.bossName,
        hp: bossHp,
        maxHp: bossMaxHp
      } : null
    })
  }

  const PROGRESS_KEY = 'LF2Mobile/stage_progress_v1'
  const RANK_SCORE = { C: 1, B: 2, A: 3, S: 4 }

  function getStageProgress() {
    try {
      const raw = window.localStorage && window.localStorage.getItem(PROGRESS_KEY)
      return raw ? JSON.parse(raw) : {}
    } catch (e) {
      return {}
    }
  }

  function saveStageRank(stageId, rank) {
    try {
      if (!window.localStorage) return
      const prog = getStageProgress()
      const prev = prog[stageId]
      if (!prev || (RANK_SCORE[rank] || 0) >= (RANK_SCORE[prev] || 0)) {
        prog[stageId] = rank
        window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog))
      }
    } catch (e) { }
  }

  return {
    STAGES: STAGES,
    DIFF_SCALE: DIFF_SCALE,
    getStageById: getStageById,
    getPreloadInfo: getPreloadInfo,
    getStageProgress: getStageProgress,
    saveStageRank: saveStageRank,
    StageController: StageController
  }
})
