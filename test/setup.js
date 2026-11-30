// Preloaded before every test (see bunfig.toml). Registers happy-dom globals
// (window, document, customElements, HTMLElement, Event, …) so DOM-dependent
// kernel tests run headless. Dev-only; never vendored into apps.
import { GlobalRegistrator } from '@happy-dom/global-registrator';

GlobalRegistrator.register();

// happy-dom has no Navigation API, and router.js reads globalThis.navigation
// once at import. Any test file that imports index.js loads the router, so the
// fake must exist before the first test file runs, not inside router.test.js.
/** @type {any} */ (globalThis).navigation = new EventTarget();
