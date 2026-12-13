/*\
 * mobile-ui.js
 * Mobile Launcher, Character & Stage Picker, Stage Mode HUD, Move List & Modals for LF2 Mobile
\*/
define(['LF/stagemode', 'LF/touchcontroller'], function (StageMode, Touchcontroller) {
  const CHAR_META = {
    50: { zh: '冰火佬', tag: 'BOSS', skills: '冰火炮 / 極地火山 / 末日爆發 / 冰火疾衝 · EX 末日災變' },
    51: { zh: '邪鬼', tag: 'BOSS', skills: '靈魂炸彈 / 暗黑重拳 / 邪鬼轟擊 / 暗影連踢 · EX 暗黑審判' },
    52: { zh: '魔裝路易斯', tag: 'EX', skills: '鳳凰展翅 / 鳳凰亂舞 / 破甲衝擊 / 光速旋風 · EX 鳳凰降臨' },
    53: { zh: '暗影戴維斯', tag: 'EX', skills: '蒼龍雙波 / 真昇龍霸 / 疾風百拳 / 烈龍飛踢 · EX 蒼龍覺醒' },
    54: { zh: '緋紅劍聖', tag: 'EX', skills: '紅蓮劍氣 / 獄炎霸王 / 煉獄鬼哭 / 紅蓮屠龍 · EX 紅蓮千刃' },
    11: { zh: '戴維斯', tag: '均衡格鬥', skills: '氣功波 / 昇龍霸 / 百烈拳 / 飛龍拳' },
    10: { zh: '伍迪', tag: '敏捷突襲', skills: '氣功波 / 虎翔霸 / 腳刀 / 瞬移' },
    9:  { zh: '丹尼斯', tag: '追蹤氣功', skills: '氣功波 / 追蹤波 / 百烈腳 / 旋風腿' },
    8:  { zh: '冰人', tag: '冰系控場', skills: '冷凍波 / 冰龍捲 / 造冰劍 / 寒冰掌' },
    7:  { zh: '火人', tag: '烈焰爆發', skills: '豪火球 / 烈火焚 / 大轟炸 / 烈焰跑' },
    6:  { zh: '路易斯', tag: '重甲騎士', skills: '衝擊掌 / 落雷霸 / 鳳凰斬 / 無影腳' },
    5:  { zh: '魯道夫', tag: '忍者暗殺', skills: '五連鏢 / 隱身術 / 分身術 / 瞬刺' },
    4:  { zh: '亨利', tag: '遠程弓手', skills: '穿空箭 / 魔王笛 / 降龍掌 / 五連矢' },
    2:  { zh: '約翰', tag: '治療法師', skills: '氣功波 / 治療術 / 氣旋斬 / 防護罩' },
    1:  { zh: '迪普', tag: '斬擊劍士', skills: '破空斬 / 霸王斬 / 鬼哭斬 / 屠龍斬' },
    30: { zh: '山賊', tag: '狂戰士', skills: '狂奔拳 / 飛身衝 / 重擊拳 / 凌空踢' }
  }

  // Featured roster order: Classic favorites + 5 NEW Boss & EX Awakened characters right at the front!
  const ROSTER_ORDER = [11, 50, 51, 52, 53, 54, 7, 8, 10, 9, 1, 6, 5, 4, 2, 30]

  function MobileUI(manager) {
    this.manager = manager
    this.characters = manager.getCharacters().sort(function (a, b) {
      const ia = ROSTER_ORDER.indexOf(a.id)
      const ib = ROSTER_ORDER.indexOf(b.id)
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    })

    this.selectedCharId = 11 // Davis default
    this.selectedStageId = 1 // Lion Forest default
    this.selectedDifficulty = 'normal'
    this.withAlly = false
    this.allyCharId = 10 // Woody ally

    this.buildDOM()
    this.bindManagerCallbacks()
    this.showLauncher()
  }

  MobileUI.prototype.buildDOM = function () {
    const $ = this
    const root = document.createElement('div')
    root.id = 'lf2-mobile-ui'
    document.body.appendChild(root)
    $.root = root

    // 1. Launcher Overlay
    const launcher = document.createElement('div')
    launcher.className = 'mob-launcher'
    root.appendChild(launcher)
    $.launcher = launcher

    // 2. In-game Stage HUD
    const hud = document.createElement('div')
    hud.className = 'stage-hud hidden'
    hud.innerHTML =
      '<div class="stage-hud-top">' +
        '<div class="sh-pill sh-stage">STAGE 1-1</div>' +
        '<div class="sh-pill sh-wave">WAVE 1/4</div>' +
        '<div class="sh-pill sh-enemies">敵人 3</div>' +
        '<div class="sh-pill sh-kills">KO 0</div>' +
      '</div>' +
      '<div class="boss-bar-wrap hidden">' +
        '<div class="boss-bar-label"><span class="boss-name">BOSS</span><span class="boss-hp-num"></span></div>' +
        '<div class="boss-bar-track"><div class="boss-bar-fill"></div></div>' +
      '</div>' +
      '<div class="wave-banner hidden"></div>' +
      '<div class="go-indicator hidden"><span>GO</span><span class="go-arrows">▶▶</span></div>'
    root.appendChild(hud)
    $.hud = hud

    // 3. Modal Overlay (Pause / Stage Clear / Game Over / Move List)
    const modal = document.createElement('div')
    modal.className = 'mob-modal-backdrop hidden'
    root.appendChild(modal)
    $.modal = modal

    $.renderLauncher()
  }

  MobileUI.prototype.bindManagerCallbacks = function () {
    const $ = this
    $.manager.onReturnHome = function () {
      $.hideHUD()
      $.hideModal()
      $.renderLauncher()
      $.showLauncher()
    }

    Touchcontroller.setCallbacks({
      onSoundToggle: function () {
        if ($.manager.sound && $.manager.sound.setMuted) {
          const next = !$.manager.sound.isMuted()
          $.manager.sound.setMuted(next)
          return next
        }
        return false
      },
      onPauseToggle: function () {
        // F1 toggles pause inside match.js
      },
      onOpenMenu: function () {
        const m = $.manager.getActiveMatch()
        if (m && m.time && !m.time.paused) {
          m.time.paused = true
        }
        $.showPauseModal()
      }
    })
  }

  MobileUI.prototype.renderLauncher = function () {
    const $ = this
    const charMeta = CHAR_META[$.selectedCharId] || { zh: '', tag: '', skills: '' }
    const stageObj = StageMode.getStageById($.selectedStageId)

    let charCardsHtml = ''
    $.characters.forEach(function (ch) {
      const m = CHAR_META[ch.id] || { zh: ch.name, tag: '' }
      const active = ch.id === $.selectedCharId ? ' active' : ''
      const isSpecial = ch.id >= 50
      const exCls = isSpecial ? ' char-ex' : ''
      const badge = isSpecial ? '<span class="cc-badge">' + m.tag + '</span>' : ''
      charCardsHtml +=
        '<button type="button" class="char-card' + active + exCls + '" data-char-id="' + ch.id + '">' +
          badge +
          '<img src="' + ch.pic + '" alt="' + ch.name + '" loading="eager" />' +
          '<div class="cc-name">' + m.zh + '</div>' +
          '<div class="cc-en">' + ch.name + '</div>' +
        '</button>'
    })

    const progress = StageMode.getStageProgress ? StageMode.getStageProgress() : {}
    let stageCardsHtml = ''
    StageMode.STAGES.forEach(function (st) {
      const active = st.id === $.selectedStageId ? ' active' : ''
      const cyberCls = st.id === 6 ? ' stage-cyber' : ''
      const clearedRank = progress[st.id]
      const badgeHtml = clearedRank
        ? '<span class="sc-rank rank-' + clearedRank.toLowerCase() + '">★ ' + clearedRank + '</span>'
        : (st.badge ? '<span class="sc-badge">' + st.badge + '</span>' : '')
      stageCardsHtml +=
        '<button type="button" class="stage-card' + active + cyberCls + '" data-stage-id="' + st.id + '">' +
          '<div class="sc-top"><span class="sc-code">STAGE ' + st.code + '</span>' + badgeHtml + '</div>' +
          '<div class="sc-name">' + st.name + '</div>' +
          '<div class="sc-boss">BOSS: ' + st.bossName.split(' ')[0] + '</div>' +
        '</button>'
    })

    $.launcher.innerHTML =
      '<div class="mob-launcher-inner">' +
        '<header class="mob-header">' +
          '<div class="mob-brand">' +
            '<span class="brand-badge">LF2 EX</span>' +
            '<div class="brand-text">' +
              '<h1>小朋友齊打交 2 現代手機版</h1>' +
              '<p>16 位角色（含 5 位 Boss / EX 覺醒）· 6 大闖關戰場 · 60fps 絲滑操作</p>' +
            '</div>' +
          '</div>' +
          '<div class="mob-header-btns">' +
            '<button type="button" class="hdr-btn" data-action="fullscreen">⛶ 全螢幕</button>' +
            '<button type="button" class="hdr-btn" data-action="movelist">📖 招式表</button>' +
            '<button type="button" class="hdr-btn hdr-vs" data-action="vsmode">⚔ 自由對戰 VS</button>' +
          '</div>' +
        '</header>' +

        '<div class="mob-body">' +
          '<section class="mob-section">' +
            '<div class="sec-title"><span>1. 選擇角色</span><span class="sec-hint">' + charMeta.zh + ' · ' + charMeta.skills + '</span></div>' +
            '<div class="char-grid">' + charCardsHtml + '</div>' +
          '</section>' +

          '<section class="mob-section">' +
            '<div class="sec-title"><span>2. 選擇關卡（闖關模式 Stage Mode）</span><span class="sec-hint">' + stageObj.desc + '</span></div>' +
            '<div class="stage-grid">' + stageCardsHtml + '</div>' +
          '</section>' +

          '<section class="mob-footer-bar">' +
            '<div class="opt-group">' +
              '<span class="opt-label">難度</span>' +
              '<button type="button" class="opt-pill' + ($.selectedDifficulty === 'easy' ? ' active' : '') + '" data-diff="easy">簡單</button>' +
              '<button type="button" class="opt-pill' + ($.selectedDifficulty === 'normal' ? ' active' : '') + '" data-diff="normal">普通</button>' +
              '<button type="button" class="opt-pill' + ($.selectedDifficulty === 'hard' ? ' active' : '') + '" data-diff="hard">困難</button>' +
            '</div>' +
            '<div class="opt-group">' +
              '<button type="button" class="opt-pill' + ($.withAlly ? ' active' : '') + '" data-action="toggle-ally">' +
                ($.withAlly ? '🤝 AI 隊友：開啟 (Woody)' : '👤 AI 隊友：關閉') +
              '</button>' +
            '</div>' +
            '<button type="button" class="start-stage-btn" data-action="start-stage">🔥 開始闖關 FIGHT!</button>' +
          '</section>' +
          '<div class="web-controls-tip">💻 電腦鍵盤：方向鍵 / WASD 移動 · J 攻擊 · K 跳躍 · L 防禦 ｜ 📱 手機：虛擬搖桿 + A/J/D + 一鍵絕招</div>' +
        '</div>' +
      '</div>'

    // Wire events
    $.launcher.querySelectorAll('[data-char-id]').forEach(function (el) {
      el.addEventListener('click', function () {
        $.selectedCharId = parseInt(el.getAttribute('data-char-id'), 10)
        $.allyCharId = $.selectedCharId === 10 ? 11 : 10
        if ($.manager.sound) $.manager.sound.play('1/m_join')
        $.renderLauncher()
      })
    })

    $.launcher.querySelectorAll('[data-stage-id]').forEach(function (el) {
      el.addEventListener('click', function () {
        $.selectedStageId = parseInt(el.getAttribute('data-stage-id'), 10)
        if ($.manager.sound) $.manager.sound.play('1/m_join')
        $.renderLauncher()
      })
    })

    $.launcher.querySelectorAll('[data-diff]').forEach(function (el) {
      el.addEventListener('click', function () {
        $.selectedDifficulty = el.getAttribute('data-diff')
        if ($.manager.sound) $.manager.sound.play('1/m_join')
        $.renderLauncher()
      })
    })

    $.launcher.querySelector('[data-action="toggle-ally"]').addEventListener('click', function () {
      $.withAlly = !$.withAlly
      if ($.manager.sound) $.manager.sound.play('1/m_join')
      $.renderLauncher()
    })

    $.launcher.querySelector('[data-action="fullscreen"]').addEventListener('click', function () {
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
    })

    $.launcher.querySelector('[data-action="movelist"]').addEventListener('click', function () {
      $.showMoveListModal()
    })

    $.launcher.querySelector('[data-action="vsmode"]').addEventListener('click', function () {
      if ($.manager.sound) {
        $.manager.sound.unlock()
        $.manager.sound.play('1/m_ok')
      }
      $.hideLauncher()
      $.hideHUD()
      $.manager.start_vs_mode()
    })

    $.launcher.querySelector('[data-action="start-stage"]').addEventListener('click', function () {
      if ($.manager.sound) {
        $.manager.sound.unlock()
        $.manager.sound.play('1/m_ok')
      }
      $.launchStage($.selectedStageId)
    })
  }

  MobileUI.prototype.launchStage = function (stageId) {
    const $ = this
    $.selectedStageId = stageId
    const stageObj = StageMode.getStageById(stageId)
    $.hideLauncher()
    $.hideModal()
    $.showHUD()

    const chObj = $.characters.find(function (c) { return c.id === $.selectedCharId })
    const playerName = chObj ? chObj.name : 'Player 1'

    $.manager.start_stage_match({
      playerName: playerName,
      charId: $.selectedCharId,
      allyCharId: $.withAlly ? $.allyCharId : null,
      bgId: stageObj.bgId,
      stage: {
        stageId: stageObj.id,
        difficulty: $.selectedDifficulty,
        onHUDUpdate: function (hudData) {
          $.updateHUD(hudData)
        },
        onStageClear: function (stats) {
          $.showStageClearModal(stats)
        },
        onGameOver: function (stats) {
          $.showGameOverModal(stats)
        }
      }
    })
  }

  MobileUI.prototype.updateHUD = function (d) {
    const $ = this
    const isPortrait = window.innerHeight > window.innerWidth
    $.hud.querySelector('.sh-stage').textContent = (isPortrait ? '' : 'STAGE ') + d.stageCode + ' ' + d.stageName
    $.hud.querySelector('.sh-wave').textContent = (isPortrait ? 'W' : 'WAVE ') + d.wave + '/' + d.totalWaves
    $.hud.querySelector('.sh-enemies').textContent = (isPortrait ? '敵' : '敵人 ') + d.enemiesLeft
    $.hud.querySelector('.sh-kills').textContent = 'KO ' + d.kills

    const bossWrap = $.hud.querySelector('.boss-bar-wrap')
    if (d.boss && d.boss.hp > 0) {
      bossWrap.classList.remove('hidden')
      bossWrap.querySelector('.boss-name').textContent = '🔥 ' + d.boss.name
      bossWrap.querySelector('.boss-hp-num').textContent = Math.max(0, Math.round(d.boss.hp)) + ' / ' + d.boss.maxHp
      const pct = Math.max(0, Math.min(100, (d.boss.hp / d.boss.maxHp) * 100))
      bossWrap.querySelector('.boss-bar-fill').style.width = pct.toFixed(1) + '%'
    } else {
      bossWrap.classList.add('hidden')
    }

    const banner = $.hud.querySelector('.wave-banner')
    if (d.bannerText) {
      banner.textContent = d.bannerText
      banner.classList.remove('hidden')
    } else {
      banner.classList.add('hidden')
    }

    const goEl = $.hud.querySelector('.go-indicator')
    goEl.classList.toggle('hidden', !d.goVisible)
  }

  MobileUI.prototype.showPauseModal = function () {
    const $ = this
    $.modal.innerHTML =
      '<div class="mob-modal">' +
        '<h2>⏸ 遊戲暫停</h2>' +
        '<p class="mm-sub">隨時可查看角色招式表或返回主選單</p>' +
        '<div class="mm-actions">' +
          '<button type="button" class="mm-btn mm-primary" data-m="resume">▶ 繼續戰鬥</button>' +
          '<button type="button" class="mm-btn" data-m="moves">📖 查看招式表</button>' +
          ($.manager.currentMode === 'stage' ? '<button type="button" class="mm-btn" data-m="restart">🔄 重新開始本關</button>' : '') +
          '<button type="button" class="mm-btn mm-danger" data-m="home">🏠 返回主選單</button>' +
        '</div>' +
      '</div>'
    $.showModal()

    $.modal.querySelector('[data-m="resume"]').addEventListener('click', function () {
      const m = $.manager.getActiveMatch()
      if (m && m.time) m.time.paused = false
      $.hideModal()
    })
    $.modal.querySelector('[data-m="moves"]').addEventListener('click', function () {
      $.showMoveListModal(true)
    })
    const restartBtn = $.modal.querySelector('[data-m="restart"]')
    if (restartBtn) {
      restartBtn.addEventListener('click', function () {
        $.launchStage($.selectedStageId)
      })
    }
    $.modal.querySelector('[data-m="home"]').addEventListener('click', function () {
      $.manager.return_to_mobile_home()
    })
  }

  MobileUI.prototype.showStageClearModal = function (stats) {
    const $ = this
    $.modal.innerHTML =
      '<div class="mob-modal mm-victory">' +
        '<div class="rank-badge rank-' + stats.rank.toLowerCase() + '">' + stats.rank + '</div>' +
        '<h2>🏆 STAGE ' + stats.stageCode + ' CLEAR!</h2>' +
        '<p class="mm-sub">' + stats.stageName + ' · ' + stats.difficulty + '</p>' +
        '<div class="mm-stats">' +
          '<div><span>通關時間</span><strong>' + stats.timeStr + '</strong></div>' +
          '<div><span>擊殺數</span><strong>' + stats.kills + '</strong></div>' +
          '<div><span>剩餘血量</span><strong>' + stats.hpPct + '%</strong></div>' +
          '<div><span>續關次數</span><strong>' + stats.continuesUsed + '</strong></div>' +
        '</div>' +
        '<div class="mm-actions">' +
          (stats.hasNextStage
            ? '<button type="button" class="mm-btn mm-primary" data-m="next">⚡ 挑戰下一關 STAGE ' + stats.nextStageId + '-1</button>'
            : '<button type="button" class="mm-btn mm-primary" data-m="next">🎉 全關卡制霸！再戰第一關</button>') +
          '<button type="button" class="mm-btn" data-m="replay">🔄 重玩本關</button>' +
          '<button type="button" class="mm-btn mm-danger" data-m="home">🏠 返回主選單</button>' +
        '</div>' +
      '</div>'
    $.showModal()

    $.modal.querySelector('[data-m="next"]').addEventListener('click', function () {
      $.launchStage(stats.hasNextStage ? stats.nextStageId : 1)
    })
    $.modal.querySelector('[data-m="replay"]').addEventListener('click', function () {
      $.launchStage(stats.stageId)
    })
    $.modal.querySelector('[data-m="home"]').addEventListener('click', function () {
      $.manager.return_to_mobile_home()
    })
  }

  MobileUI.prototype.showGameOverModal = function (stats) {
    const $ = this
    $.modal.innerHTML =
      '<div class="mob-modal mm-gameover">' +
        '<h2>💀 戰鬥失敗</h2>' +
        '<p class="mm-sub">STAGE ' + stats.stageCode + ' ' + stats.stageName + ' · 擊殺 ' + stats.kills + ' 名敵人</p>' +
        '<div class="mm-actions">' +
          '<button type="button" class="mm-btn mm-primary" data-m="continue">❤️ 免費復活續關（滿血滿魔）</button>' +
          '<button type="button" class="mm-btn" data-m="replay">🔄 從頭挑戰本關</button>' +
          '<button type="button" class="mm-btn mm-danger" data-m="home">🏠 返回主選單</button>' +
        '</div>' +
      '</div>'
    $.showModal()

    $.modal.querySelector('[data-m="continue"]').addEventListener('click', function () {
      const m = $.manager.getActiveMatch()
      if (m && m.stage_controller) {
        m.stage_controller.revivePlayer()
      }
      $.hideModal()
    })
    $.modal.querySelector('[data-m="replay"]').addEventListener('click', function () {
      $.launchStage(stats.stageId)
    })
    $.modal.querySelector('[data-m="home"]').addEventListener('click', function () {
      $.manager.return_to_mobile_home()
    })
  }

  MobileUI.prototype.showMoveListModal = function (returnToPause) {
    const $ = this
    let rows = ''
    ROSTER_ORDER.forEach(function (cid) {
      const m = CHAR_META[cid]
      const ch = $.characters.find(function (c) { return c.id === cid })
      if (!m || !ch) return
      rows +=
        '<div class="ml-row">' +
          '<img src="' + ch.pic + '" alt="' + ch.name + '" />' +
          '<div><strong>' + m.zh + ' (' + ch.name + ')</strong><span>' + m.skills + '</span></div>' +
        '</div>'
    })

    $.modal.innerHTML =
      '<div class="mob-modal mm-movelist">' +
        '<h2>📖 手機操作與角色招式表</h2>' +
        '<p class="mm-sub">右側快捷鍵已內建經典出招：<b>氣功(D→A)</b>、<b>上技(D↑A)</b>、<b>下技(D↓A)</b>、<b>特技(D→J)</b>、<b>衝刺(RUN)</b>。<br>走過地上 <b>🥛牛奶 (+200 HP)</b> 與 <b>🍺啤酒 (+250 MP)</b> 會自動撿取，按 <b>A</b> 可撿武器！</p>' +
        '<div class="ml-list">' + rows + '</div>' +
        '<div class="mm-actions">' +
          '<button type="button" class="mm-btn mm-primary" data-m="close">知道了</button>' +
        '</div>' +
      '</div>'
    $.showModal()

    $.modal.querySelector('[data-m="close"]').addEventListener('click', function () {
      if (returnToPause) {
        $.showPauseModal()
      } else {
        $.hideModal()
      }
    })
  }

  MobileUI.prototype.showLauncher = function () {
    this.launcher.classList.remove('hidden')
  }
  MobileUI.prototype.hideLauncher = function () {
    this.launcher.classList.add('hidden')
  }
  MobileUI.prototype.showHUD = function () {
    this.hud.classList.remove('hidden')
  }
  MobileUI.prototype.hideHUD = function () {
    this.hud.classList.add('hidden')
  }
  MobileUI.prototype.showModal = function () {
    this.modal.classList.remove('hidden')
  }
  MobileUI.prototype.hideModal = function () {
    this.modal.classList.add('hidden')
  }

  return MobileUI
})
