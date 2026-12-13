// Local-first offline resource map for LF2 Mobile (Capacitor / PWA)
// Always falls back to the local bundled assets inside LF2_19/.
define({
  condition: 'location contain __never_external_cdn__',
  resource: {}
})
