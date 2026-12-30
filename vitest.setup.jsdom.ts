// Recent Node versions define their own `localStorage` global, which is
// undefined without a storage file and hides the one jsdom provides.
const { jsdom } = globalThis as unknown as { jsdom: { window: Window } }

Object.defineProperty(globalThis, 'localStorage', {
  value: jsdom.window.localStorage,
  configurable: true,
})
