# auril.js

**View source is back.** Every file your app runs is the file in your repo.
No build, no bundler, no `node_modules`. The browser does the rest.

auril.js is a no-build frontend kernel for personal apps. See it run, and read
its source next to it, at **[nogo.github.io/auril](https://nogo.github.io/auril/)**.

## Why

**The browser grew up. Your stack can shrink.**

Every small app hits the same wall. A pantry tracker, a local dashboard, a
quick CRUD tool: each one needs shared state, a router, and updates that leave
your cursor where it was. Plain JavaScript gets messy fast. A framework cleans
it up, and hands you a bundler, a build step and a `node_modules` folder in
return. Six months later, the repo no longer builds.

That trade made sense ten years ago. It no longer does. Today the browser
routes, with the Navigation API. It runs components, as custom elements. It
moves a node without losing its state, with `moveBefore()`. It tells every tab
when storage changes. What is left is glue.

auril.js is that glue, and then it stops. Nine small files. No install, no
compiler, no lockfile. The code you write is the code the browser runs, so when
something breaks, you open the file and read it.

- **Read it.** Every line that runs is plain source: the kernel, and the morph
  engine beside it. Nothing is minified. Nothing is generated.
- **Run it.** Any static server will do. No npm, no bundler, no build step
  between your editor and the browser.
- **Keep it.** You copy auril into your app and pin it. It changes when you
  decide, by a diff you can read. No toolchain rots underneath it.

### Your AI reads it too

[FRAMEWORK.md](./FRAMEWORK.md) is the whole contract, in under 5,000 words. Put
it in a prompt next to your app, and the model knows every rule auril has. The
contract, the kernel and Idiomorph together are about 105 KB of plain text: a
small slice of a modern context window. The APIs follow lit-html and Redux, so
the model starts from what it already knows. Every app from `new-app.sh` gets
an `AGENTS.md` that tells its coding agent where the contract is.

### Six rules keep it small

Every personal framework dies the same way. It grows into the bloat it was
built to escape. These rules are as much the framework as the code is.

1. **Two-app rule.** Nothing enters the kernel until at least two apps need it
   *today*. Not hypothetically.
2. **A hard ceiling.** CI fails the build when the kernel outgrows its budget.
   To add a line, delete one first.
3. **Platform first.** `<dialog>`, `popover`, `:has()`, form validation, View
   Transitions: reach for those before writing JavaScript.
4. **Near-frozen.** Bug fixes always welcome. For features, the default answer
   is no.
5. **Source-only.** No minified artifact ships. If an app needs minification,
   that app owns the build step.
6. **The docs are the contract.** Every kernel change updates
   [FRAMEWORK.md](./FRAMEWORK.md) in the same commit. Undocumented behaviour is
   not part of the framework.

[PERFORMANCE.md](./PERFORMANCE.md) records what the model measurably costs.
[ALTERNATIVES.md](./ALTERNATIVES.md) records the alternative tiny kernels and
why string plus morph won.

## Quick Start

Clone the repo and serve it with the bundled dev server (live reload + SPA
deep-link fallback):

```sh
bun serve.js
```

Then open:

```text
http://localhost:8000/            the project site, running auril on itself
http://localhost:8000/examples/    demo gallery: todos, counter, async, router, animation, a2ui, dbmonster
```

Enable debug logging with:

```text
http://localhost:8000/examples/todos/?auril-dev
```

No Bun? Any static server works, e.g. `python3 -m http.server` — but it has no
live reload and 404s on routed deep links (refreshing `/v/personal/`), so it
cannot develop a `Router` app.

## Example

The smallest complete app, `examples/counter/app.js`. The site's hero runs this
file; `test/site.test.js` keeps this copy equal to it.

```js
// The smallest possible auril app: one store, one component, ~30 lines.
import { html, AurilElement, Store } from '../../src/index.js';

const store = new Store({ count: 0 }, { persist: ['count'], key: 'auril-example-counter' });
AurilElement.store = store;

class CounterApp extends AurilElement {
  onConnect() {
    this.watch(); // re-render on any store change
    this.delegate('click', '[data-step]', (_, el) => {
      const step = Number(el.getAttribute('data-step'));
      store.set((s) => ({ count: s.count + step }));
    });
    this.delegate('click', '.reset', () => store.set({ count: 0 }));
  }

  render() {
    const { count } = store.state;
    return html`
      <button data-step="-1" aria-label="Decrement">−</button>
      <output>${count}</output>
      <button data-step="1" aria-label="Increment">+</button>
      <button class="reset" ${count === 0 ? 'disabled' : ''}>Reset</button>
      <p>Persisted to localStorage — reload the page, the count survives.
         Open a second tab: the store syncs across tabs.</p>`;
  }
}

customElements.define('counter-app', CounterApp);
```

```html
<counter-app></counter-app>
<script type="module" src="./app.js"></script>
```

## Modules

### `html`, `raw`, `escapeHtml`

`html` is a tagged template for safe HTML strings. Interpolated values are
escaped by default. Arrays join. `null`, `undefined`, and `false` render as
nothing. Nested `html` template results compose without double escaping.

```js
const item = (todo) => html`<li id="todo-${todo.id}">${todo.text}</li>`;
const list = html`<ul>${todos.map(item)}</ul>`;
```

Use `raw(str)` only for trusted markup, such as sanitized markdown renderer
output. Never wrap user input in `raw()`. Trusted results are branded with
`Symbol.for('auril.raw')` rather than `instanceof`, so two vendored copies of the
kernel on one page compose instead of double-escaping across the seam.

Always **quote interpolated attribute values** — `class="${x}"`, never
`class=${x}`. Escaping covers `&<>"'` but not spaces or `=`, so an unquoted value
is an injection vector escaping cannot close. The one exception is a
boolean-attribute flag built from literals
(`<input type="checkbox" ${done ? 'checked' : ''}>`), where the interpolated text
never comes from data.

`0` renders, so guard optional markup with a real boolean —
`items.length > 0 && html\`…\``. `items.length && …` prints a bare `0` when the
list is empty.

### `morph`

`morph(target, content, options?)` updates a target element's children to match
an HTML string while preserving focus, selection, scroll, and node identity.
The focused element's value is never overwritten (`ignoreActiveValue`), so an
input that triggers a re-render on every keystroke keeps its text, cursor, and
IME composition; the value resyncs from markup on blur. This also holds inside
a shadow root. Bind such inputs in
markup (`value="${s.query}"`) so they also stay correct while not focused.

Give repeated items stable `id` attributes so reorders pair the right nodes:

```js
html`<li id="todo-${todo.id}">${todo.text}</li>`;
```

Idiomorph uses `Element.moveBefore()` where available (Chrome 133+, Firefox), so
a reorder moves nodes atomically: iframes keep their content, focus stays, and
a nested `AurilElement` is not remounted (it defines `connectedMoveCallback`).
A reorder can still restart a running CSS animation: Idiomorph parks some
moved nodes outside the list, and Chrome restarts an animation on a move into
another parent.

### `AurilElement`

`AurilElement` is a custom-element base class for light-DOM components.

```js
class TodoList extends AurilElement {
  onConnect() {
    this.watch((s) => s.todos, () => this.update());
  }

  render() {
    return html`...`;
  }
}
```

Useful methods:

- `this.on(target, type, handler)` adds an event listener and removes it
  automatically on disconnect.
- `this.delegate(type, selector, handler)` delegates events to matching
  descendants and removes the listener automatically on disconnect — prefer it
  over bare `delegate(this, …)` inside a component.
- `this.watch()` re-renders on any store change.
- `this.watch(cb)` calls `cb(state)` on any store change.
- `this.watch(selector, cb)` calls `cb(slice, state)` only when the selected
  slice changes by `===`.
- `this.update()` morphs the element to match `render()` — skipped when the
  rendered string is unchanged, so broad `watch()` subscriptions stay cheap.
  It never morphs into a nested `AurilElement`, which renders itself; give a
  nested component an `id` and attributes that name what it shows. For work
  after the render (focus, measuring), override `update()` and call
  `super.update()` first.

`on()`, `delegate()`, and `watch()` throw when called before connect or after
disconnect — call them from `onConnect()`. A failing `render()` is passed to
`reportError()` (tag name in the message, original error on `.cause`) and never
rethrown, so the connect path and the store-driven path fail identically.

Component-local state should live in private fields:

```js
class EditorPanel extends AurilElement {
  #editingId = null;
}
```

Shared state belongs in `Store`.

### `Store`

`Store` is a small observable state container. Updates are batched per
microtask, so multiple synchronous `set()` calls produce one notification.

```js
const store = new Store(
  { filter: 'all', todos: [] },
  { persist: ['filter'], key: 'todos-store', version: 1 },
);

store.set({ filter: 'done' });
store.set((s) => ({ todos: [...s.todos, todo] }));

const unsubscribe = store.subscribe((state) => {
  console.log(state);
});
```

Persistence uses `localStorage` for selected keys. Storage failures degrade
silently to in-memory state. An optional `version` discards incompatible saved
data (defaults win) when you bump it after a persisted shape changes, instead
of hydrating stale data. A subscriber that throws is caught and logged, so one
bad subscriber never blocks the others in a batch.

Persisted slices also sync across browser tabs: a `storage` event from another
tab re-applies the saved keys (last write wins; non-persisted keys untouched).
Only keys whose value actually differs are patched — otherwise the adopting tab
would write back and bounce the change to the sender, and every subscriber would
fire on each event because `JSON.parse` hands back fresh references.
`store.destroy()` detaches that listener; apps rarely need it, tests do.

### `Router`

`Router` is a small client-side router built on the Navigation API (Baseline
newly available 2026-01) and `URLPattern` (Baseline newly available 2025-09).

```js
const router = new Router()
  .route('/v/:vault/', ({ vault }) => showHome(vault))
  .route('/v/:vault/review/:year', ({ vault, year }) => showReview(vault, year))
  .route('/search', (_, url) => showSearch(url.searchParams.get('q')))
  .notFound((url) => showMissing(url.pathname))
  .start();

router.go('/v/personal/');
```

Handlers receive `(params, url)`. Routes match on `url.pathname` only; query
state comes off `url.searchParams`.

One `navigate` listener intercepts same-origin navigations — link clicks,
back/forward, and `go()`. Hash-only changes, downloads, **POST** form
submissions, and cross-origin navigations are left to the browser, as are
unmatched paths when no `notFound` handler is registered. GET form submissions
are ordinary navigations and stay routed. `start()` throws if called twice.

A route handler may return a promise, and the navigation finishes once it
settles. An app that wants a View Transition returns its `updateCallbackDone`,
so the browser does not restore scroll or reset focus before the new view is in
place.

### `delegate`

`delegate(root, type, selector, handler)` handles events from matching
descendants.

```js
delegate(this, 'click', '.destroy', (event, button) => {
  removeTodo(button.closest('li').id);
});
```

`delegate(root, …)` is the bare helper. Inside an `AurilElement`, prefer
`this.delegate(type, selector, handler)`, which scopes to the element and removes
the listener on disconnect; bare `delegate(this, …)` stacks listeners across
reconnects.

Non-bubbling events (`focus`, `blur`, `mouseenter`, `mouseleave`) never reach
`root` in the bubble phase — pass `{ capture: true }` for those.

### `socket`

`socket(path, handlers)` opens a WebSocket to the page's host (`ws:` or `wss:`
follows the page) and reopens it after a drop: retries back off from 0.5 s to
10 s, and a tab becoming visible or the network returning reconnects at once.

```js
const live = socket('/ws', {
  onOpen: () => live.send(JSON.stringify({ t: 'hello' })), // every connect
  onMessage: (data) => receive(JSON.parse(data)),          // passed through as delivered
  onClose: () => store.set({ status: 'reconnecting' }),    // each drop
});
```

`send()` returns `false` while the socket is not open; nothing queues. `close()`
stops it for good — call it inside `onClose` to give up.

### `dev`

Debug logging is opt-in:

```js
dev.enabled = true;
dev.log('store.set', patch);
```

Or add `?auril-dev` to the URL. When enabled, `AurilElement` logs each
connect / disconnect / update, and every `Store` registers itself at
`globalThis.__auril[key]` for console inspection (`__auril['todos-store'].state`).

## Vendoring Into An App

auril.js is meant to be copied into apps, not installed from a registry.

```sh
./vendor.sh ../budget/web/auril
```

The script copies `src/`, `FRAMEWORK.md`, and `LICENSE` into the destination.
Your app then imports:

```js
import { html, AurilElement, Store } from './auril/index.js';
```

Upgrade deliberately by re-running `vendor.sh` and reviewing the diff like any
dependency bump.

## The Kit

When two apps carry the same component, it moves to `kit/`, not into the
kernel. The kernel never imports it. An app copies only the parts it uses.

- `tokens.css`, `base.css`: the token contract and house styles. Every rule
  sits in `:where()`, so one app class overrides it.
- `<a2ui-surface>`: draws an [A2UI](https://a2ui.org) v1.0 surface. A2UI is an
  open format in which an AI agent sends UI as JSON data, not code. Nothing the
  agent writes runs, and each surface renders in its own shadow root.
- `confirm.js` (a two-tap delete) and `icons.js` (Lucide icons as inline SVG).
- `starter/`: an app shell with login, an offline service worker and one screen.

```sh
./new-app.sh ../pantry "Pantry"        # new app: shell, kernel, kit, AGENTS.md
./kit.sh ../my-app/web/kit a2ui confirm # parts into an existing app
```

See [kit/KIT.md](./kit/KIT.md) for the components and
[kit/UI.md](./kit/UI.md) for the UI standard.

## What It Costs

Morphing is not free. Measured in Chrome under a 4× CPU throttle, a mid-range
phone:

- Morphing costs 6–9× `innerHTML`. The multiplier buys node identity and
  focus, which `innerHTML` cannot keep at any speed.
- The cost follows tree size, not change size: changing one row costs 82–100 %
  of changing every row.
- So keep a component under ~250 nodes. Split a larger view into several
  components, each with a scoped `watch(selector, cb)`.

The numbers, the method and the assumptions that turned out wrong are in
[PERFORMANCE.md](./PERFORMANCE.md).

## When auril.js Is The Wrong Tool

Every tool has an edge. Here is where this one ends.

- **You need old browsers.** `Router` requires the Navigation API (Baseline
  2026: Chrome 102+, Firefox 147+, Safari 26.2+) and `URLPattern` (Baseline
  2025), with no fallback.
- **You need server rendering.** auril renders in the browser. There is no SSR,
  and none is planned.
- **You reorder large lists of components in Safari.** Safari has no
  `moveBefore()`, so a reorder there remounts the components it moves.
- **Your views cannot be split under ~250 nodes.** Morphing walks the whole
  tree on every update. A 1,000-node component pays ~30 ms per update under
  throttle.
- **You are a team that needs an ecosystem.** No plugins, no devtools
  extension, no Stack Overflow answers. In return, you can read all of it
  yourself.
- **You want semver and a registry.** Vendoring is the distribution model, on
  purpose.
- **You want a framework that grows with you.** This one is near-frozen by
  design. If your app outgrows it, the exit is the entry in reverse: plain ES
  modules on web standards. You leave with your code intact.

## Development

Run the dev server (static files, live reload, SPA deep-link fallback):

```sh
bun serve.js [port]   # default port 8000
```

Run tests:

```sh
bun test
```

Run type checking:

```sh
bunx tsc -p jsconfig.json
```

Run the benchmarks — wide update, narrow update, fan-out — in the system Chrome
via `playwright-core` at a 4× CPU throttle:

```sh
bun run bench                     # writes bench/results.json
bun bench/run.js --throttle=1     # unthrottled
```

`bench/index.html` also runs standalone: serve the repo and open `/bench/`.
See the Benchmarks section of [FRAMEWORK.md](./FRAMEWORK.md) for the committed
baseline and what it implies for component size.

Check the kernel against its line budget (the number is in FRAMEWORK.md):

```sh
wc -l src/*.js
```

## Project Layout

```text
src/
  html.js        escaped HTML template helper
  morph.js       Idiomorph wrapper
  element.js     AurilElement
  store.js       observable store
  router.js      Navigation API router
  socket.js      reconnecting WebSocket
  delegate.js    event delegation helper
  dev.js         opt-in debug logging
  index.js       public exports
  vendor/        pinned third-party code
kit/             shared UI parts, outside the kernel (KIT.md, UI.md)
starter/         app shell that new-app.sh copies
examples/        demo gallery (todos, counter, async, router, animation, a2ui, dbmonster); examples/todos/ is the canonical usage reference
test/            bun tests (happy-dom)
bench/           browser benchmarks (Playwright + system Chrome); results.json is committed
FRAMEWORK.md     compact canonical framework contract
PERFORMANCE.md   measured costs, closed decisions, revisit triggers
ALTERNATIVES.md  researched landscape of alternative kernels
vendor.sh        copy kernel into an app
kit.sh           copy kit parts into an app
new-app.sh       start a new app from the starter, with an AGENTS.md for coding agents
serve.js         static dev server (live reload, SPA fallback)
index.html       project site; site.js shows its own source with auril
```

## License

MIT — see [LICENSE](./LICENSE). `vendor.sh` copies the license file into the
destination, so vendored copies carry the notice MIT requires.

`src/vendor/idiomorph.js` is Idiomorph v0.8.0 under Zero-Clause BSD, which
imposes no notice requirement of its own.
