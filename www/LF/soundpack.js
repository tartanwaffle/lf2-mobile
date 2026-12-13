/*\
 * soundpack
 * Upgraded Web Audio API + HTML5 Audio fallback sound sprite manager for mobile (iOS/Android/Web)
\*/

define(['core/effects-pool'], function (Feffects) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  const basic_support = !!(AudioCtx || document.createElement('audio').canPlayType)

  let sharedCtx = null
  const pendingPacks = []

  function getAudioContext() {
    if (!AudioCtx) return null
    if (!sharedCtx) {
      try {
        sharedCtx = new AudioCtx()
      } catch (e) {
        return null
      }
    }
    return sharedCtx
  }

  function unlockAudio() {
    const ctx = getAudioContext()
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () { })
    }
    for (let i = 0; i < pendingPacks.length; i++) {
      pendingPacks[i].ensureLoaded()
    }
  }

  ;['touchstart', 'pointerdown', 'mousedown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, unlockAudio, { passive: true })
  })

  function WebAudioPack(data, resourcemap) {
    this.data = data
    this.resourcemap = resourcemap
    this.frames = data.sound || {}
    this.audioBuffer = null
    this.loading = false
    this.failed = false
    this.ensureLoaded()
  }

  WebAudioPack.prototype.ensureLoaded = function () {
    const self = this
    if (self.audioBuffer || self.loading || self.failed) return
    const ctx = getAudioContext()
    if (!ctx) {
      self.failed = true
      return
    }
    self.loading = true

    const exts = (self.data.ext && self.data.ext.length) ? self.data.ext : ['mp3', 'ogg']
    let idx = 0

    function tryNext() {
      if (idx >= exts.length) {
        self.loading = false
        self.failed = true
        return
      }
      let src = self.data.file + '.' + exts[idx++]
      if (self.resourcemap) {
        src = self.resourcemap.get(src)
      }
      fetch(src)
        .then(function (resp) {
          if (!resp.ok) throw new Error('HTTP ' + resp.status)
          return resp.arrayBuffer()
        })
        .then(function (buf) {
          return ctx.decodeAudioData(buf)
        })
        .then(function (decoded) {
          self.audioBuffer = decoded
          self.loading = false
        })
        .catch(function () {
          tryNext()
        })
    }

    tryNext()
  }

  WebAudioPack.prototype.play = function (id, muted) {
    if (muted) return
    const frame = this.frames[id]
    if (!frame) return
    const ctx = getAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () { })
    }
    if (!this.audioBuffer) {
      this.ensureLoaded()
      return
    }
    try {
      const src = ctx.createBufferSource()
      src.buffer = this.audioBuffer
      src.connect(ctx.destination)
      const start = Math.max(0, frame.start)
      const duration = Math.max(0.02, frame.end - frame.start)
      src.start(0, start, duration)
    } catch (e) {
      // ignore playback race errors
    }
  }

  function soundmanager(config) {
    if (!config || !basic_support) {
      return {
        play: function () { },
        TU: function () { },
        setMuted: function () { },
        isMuted: function () { return true },
        unlock: function () { },
        dummy: true
      }
    }
    this.packs = {}
    this.buffer = {}
    this.time = 0
    this.muted = false
    const This = this
    for (let i = 0; i < config.packs.length; i++) {
      const packData = config.packs[i].data
      const packId = config.packs[i].id
      if (AudioCtx) {
        const wap = new WebAudioPack(packData, config.resourcemap)
        This.packs[packId] = wap
        pendingPacks.push(wap)
      } else {
        ;(function (pData, pId) {
          This.packs[pId] = new Feffects({
            circular: false,
            init_size: 4,
            batch_size: 4,
            max_size: 12,
            construct: function () {
              return new soundsprite(pData, config.resourcemap)
            }
          })
        }(packData, packId))
      }
    }
  }

  soundmanager.prototype.setMuted = function (m) {
    this.muted = !!m
  }

  soundmanager.prototype.isMuted = function () {
    return !!this.muted
  }

  soundmanager.prototype.unlock = function () {
    unlockAudio()
  }

  soundmanager.prototype.play = function (path) {
    if (this.muted || !path) return
    if (this.buffer[path]) {
      return // play each sound once only in one TU
    }
    this.buffer[path] = true
    let I, id
    if (path.charAt(1) === '/') {
      I = path.charAt(0)
      id = path.slice(2)
    } else {
      const str = path.split('/')
      I = str[0]
      id = str[1]
    }
    const pack = this.packs[I]
    if (!pack) return
    if (pack instanceof WebAudioPack) {
      pack.play(id, this.muted)
    } else if (pack.create) {
      pack.create(id)
    }
  }

  soundmanager.prototype.TU = function () {
    this.time++
    if (this.time % 5 === 0) {
      for (const I in this.buffer) {
        this.buffer[I] = null
      }
    }
  }

  // Always enable sound on modern browsers/mobile (Web Audio unlocks on first touch)
  soundmanager.support = function (callback) {
    if (!basic_support) return
    setTimeout(function () {
      callback({ autoplay: true, webaudio: !!AudioCtx })
    }, 0)
  }

  // Fallback HTML5 Audio sprite for environments without Web Audio API
  const types = {
    mp3: 'audio/mpeg',
    ogg: 'audio/ogg',
    wav: 'audio/wav',
    aac: 'audio/aac',
    m4a: 'audio/x-m4a'
  }
  function soundsprite(data, resourcemap) {
    const This = this
    const audio = this.audio = document.createElement('audio')
    this.frame = data.sound
    audio.preload = 'auto'
    for (let i = 0; i < data.ext.length; i++) {
      const source = document.createElement('source')
      let src = data.file + '.' + data.ext[i]
      if (resourcemap) {
        src = resourcemap.get(src)
      }
      source.src = src
      if (types[data.ext[i]]) {
        source.type = types[data.ext[i]]
      }
      audio.appendChild(source)
    }
    audio.addEventListener('timeupdate', function () { This.timeupdate() }, true)
    this.die()
  }
  soundsprite.prototype.born = function (id) {
    if (id && this.frame[id]) {
      this.current = this.frame[id]
      if (this.audio.readyState >= 2) {
        try {
          this.audio.currentTime = this.current.start
          const p = this.audio.play()
          if (p && p.catch) p.catch(function () { })
          this.dead = false
          return
        } catch (e) { }
      }
    }
    this.parent.die(this)
  }
  soundsprite.prototype.die = function () {
    this.dead = true
  }
  soundsprite.prototype.timeupdate = function () {
    if (this.current) {
      if (this.audio.currentTime < this.current.start - 0.05 ||
        this.audio.currentTime > this.current.end) {
        this.audio.pause()
        if (!this.dead) {
          this.parent.die(this)
        }
      }
    }
  }

  return soundmanager
})
