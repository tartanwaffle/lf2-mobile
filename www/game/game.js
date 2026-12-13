(function () {
  var flf_config = { root: './', package: 'LF2_19' }
  if (document.getElementById('flf-config')) {
    flf_config = JSON.parse(document.getElementById('flf-config').innerHTML)
  }

  requirejs.config({
    baseUrl: flf_config.root || './',
    paths: {},
    config: {}
  })

  requirejs(['LF2_19/lf2-data-bundle'], function () {
    requirejs([
      'core/support',
      'LF/loader!' + flf_config.package,
      'LF/manager',
      'LF/mobile-ui',
      'LF/util',
      'game/buildinfo',
      'core/css!LF/application.css',
      'core/css!LF/mobile.css'
    ], function (Fsupport, pkg, Manager, MobileUI, util, buildinfo) {
    if (typeof console === 'undefined') {
      window.console = {
        log: function () { }, error: function () { }, info: function () { },
        debug: function () { }, warn: function () { }
      }
    }

    if (flf_config.package.indexOf('http') === 0) {
      pkg.path = flf_config.package
      pkg.location = flf_config.package
    } else {
      pkg.path = util.normalize_path(flf_config.package)
      pkg.location = util.normalize_path((flf_config.root || './') + flf_config.package)
    }

    if (util.div('window_caption_title')) {
      util.div('window_caption_title').innerHTML = (buildinfo && buildinfo.version) || 'LF2 Mobile'
    }

    var manager = new Manager(pkg, buildinfo || { version: 'LF2 Mobile 1.0', timestamp: '' })
    var mobileUI = new MobileUI(manager)

    // Expose for debugging / Capacitor bridge hooks
    window.LF2Mobile = {
      manager: manager,
      ui: mobileUI
    }

    // Attempt Capacitor StatusBar / ScreenOrientation integration if running inside native app
    try {
      if (window.Capacitor && window.Capacitor.Plugins) {
        var StatusBar = window.Capacitor.Plugins.StatusBar
        if (StatusBar && StatusBar.hide) {
          StatusBar.hide().catch(function () { })
        }
      }
      if (screen && screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(function () { })
      }
    } catch (e) { }
    })
  })
}())
