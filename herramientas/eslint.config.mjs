// Revisión automática antes de cada versión. Lo principal: que ninguna función se declare dos veces
// (así se dañó Movimientos en la 16.3) y que no se use un nombre que no existe.
export default [{
  files: ['**/*.js'],
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'script',
    globals: {
      window: 'readonly', document: 'readonly', navigator: 'readonly', location: 'readonly', localStorage: 'readonly',
      sessionStorage: 'readonly', fetch: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly',
      clearInterval: 'readonly', requestAnimationFrame: 'readonly', cancelAnimationFrame: 'readonly', getComputedStyle: 'readonly',
      MutationObserver: 'readonly', Blob: 'readonly', URL: 'readonly', FileReader: 'readonly', TextEncoder: 'readonly',
      TextDecoder: 'readonly', crypto: 'readonly', btoa: 'readonly', atob: 'readonly', Intl: 'readonly', console: 'readonly',
      PublicKeyCredential: 'readonly', Uint8Array: 'readonly', AbortController: 'readonly', Promise: 'readonly',
      matchMedia: 'readonly', history: 'readonly', screen: 'readonly', Event: 'readonly', CustomEvent: 'readonly',
      HTMLElement: 'readonly', Node: 'readonly', performance: 'readonly', CompressionStream: 'readonly', Response: 'readonly',
      confirm: 'readonly', alert: 'readonly', prompt: 'readonly', XMLHttpRequest: 'readonly', Image: 'readonly', ResizeObserver: 'readonly',
      IntersectionObserver: 'readonly', DOMParser: 'readonly', Headers: 'readonly', Request: 'readonly', DecompressionStream: 'readonly', File: 'readonly'
    }
  },
  rules: {
    'no-redeclare': 'error',
    'no-func-assign': 'error',
    'no-dupe-keys': 'error',
    'no-undef': 'error',
    'no-unreachable': 'error',
    'no-dupe-args': 'error',
    'no-self-assign': 'error'
  }
}];
