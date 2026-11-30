import { test, expect } from 'bun:test';
import { AurilElement } from '../src/element.js';
import { Store } from '../src/store.js';

const tick = () => new Promise((resolve) => queueMicrotask(resolve));

let uid = 0;
/** Define a one-off AurilElement subclass with the given prototype methods. @param {Record<string, any>} [proto] */
function create(proto = {}) {
  class El extends AurilElement {}
  Object.assign(El.prototype, proto);
  const tag = `auril-test-${uid++}`;
  customElements.define(tag, El);
  return /** @type {any} */ (document.createElement(tag));
}

test('on() listener is removed on disconnect', () => {
  let count = 0;
  const el = create({ onConnect() { this.on(this, 'ping', () => count++); } });
  document.body.append(el);
  el.dispatchEvent(new Event('ping'));
  expect(count).toBe(1);
  el.remove();
  el.dispatchEvent(new Event('ping'));
  expect(count).toBe(1); // listener died with the element
});

test('watch(selector, cb) fires only on slice change and unsubscribes on disconnect', async () => {
  const store = new Store({ a: 1, b: 1 });
  AurilElement.store = store;
  /** @type {number[]} */
  const seen = [];
  const el = create({ onConnect() { this.watch((/** @type {any} */ s) => s.a, (/** @type {number} */ a) => seen.push(a)); } });
  document.body.append(el);

  store.set({ b: 2 }); // unrelated slice
  await tick();
  expect(seen).toEqual([]); // a unchanged → no call

  store.set({ a: 2 });
  await tick();
  expect(seen).toEqual([2]);

  el.remove();
  store.set({ a: 3 });
  await tick();
  expect(seen).toEqual([2]); // unsubscribed on disconnect
});

test('on(), delegate(), and watch() throw before connect', () => {
  AurilElement.store = new Store({ x: 1 });
  const el = create();
  expect(() => el.on(el, 'click', () => {})).toThrow(/before connect/);
  expect(() => el.delegate('click', 'a', () => {})).toThrow(/before connect/);
  expect(() => el.watch()).toThrow(/before connect/);
});

test('on(), delegate(), and watch() throw after disconnect', () => {
  AurilElement.store = new Store({ x: 1 });
  const el = create();
  document.body.append(el);
  el.remove();
  // The signal survives disconnect in aborted form, and addEventListener with an
  // aborted signal is a silent no-op — so these must throw rather than no-op.
  expect(() => el.on(el, 'click', () => {})).toThrow(/after disconnect/);
  expect(() => el.delegate('click', 'a', () => {})).toThrow(/after disconnect/);
  expect(() => el.watch()).toThrow(/after disconnect/);
});

test('a failing render() is reported once per path, never rethrown', () => {
  const el = create({ render() { throw new Error('boom'); } });
  const orig = globalThis.reportError;
  /** @type {any[]} */
  const reported = [];
  globalThis.reportError = (/** @type {any} */ err) => { reported.push(err); };
  try {
    document.body.append(el); // connect path: must not escape connectedCallback
    el.update();              // store-driven path: same behaviour
  } finally {
    globalThis.reportError = orig;
  }
  expect(reported.length).toBe(2);
  expect(reported[0].message).toMatch(/render failed in <auril-test-/);
  expect(reported[0].cause.message).toBe('boom');
  el.remove();
});

test('update() morphs render() output into the element', () => {
  const el = create({ render() { return '<p class="x">hi</p>'; } });
  document.body.append(el); // connectedCallback runs update() because render is defined
  expect(el.querySelector('p.x')?.textContent).toBe('hi');

  el.render = () => '<p class="x">bye</p>';
  el.update();
  expect(el.querySelector('p.x')?.textContent).toBe('bye');
});

test('update() skips the morph when render() output is unchanged', () => {
  const el = create({ render() { return '<p class="x">hi</p>'; } });
  document.body.append(el);

  // Out-of-band DOM mutation as a probe: a skipped morph leaves it in place.
  el.querySelector('p.x').textContent = 'mutated';
  el.update(); // same render output → skipped
  expect(el.querySelector('p.x')?.textContent).toBe('mutated');

  el.render = () => '<p class="x">changed</p>';
  el.update(); // output differs → real morph
  expect(el.querySelector('p.x')?.textContent).toBe('changed');
});

test('update() refreshes a focused button — a label is not a value', () => {
  const el = create({ label: 'off', render() { return `<button class="t">${this.label}</button>`; } });
  document.body.append(el);
  const button = /** @type {HTMLButtonElement} */ (el.querySelector('button.t'));
  button.focus();
  expect(document.activeElement).toBe(button);

  el.label = 'on';
  el.update(); // a toggle that relabels itself is the common case; it must not go stale
  expect(el.querySelector('button.t')?.textContent).toBe('on');
});

test('update() leaves the value of the input being typed into alone', () => {
  const el = create({ value: 'a', render() { return `<input class="q" value="${this.value}">`; } });
  document.body.append(el);
  const input = /** @type {HTMLInputElement} */ (el.querySelector('input.q'));
  input.focus();
  input.value = 'half-typed';

  el.value = 'b';
  el.update();
  expect(input.value).toBe('half-typed'); // focused: the keystrokes win

  input.blur();
  el.value = 'c';
  el.update();
  expect(/** @type {HTMLInputElement} */ (el.querySelector('input.q')).value).toBe('c'); // blurred: markup wins
});

test('update() morphs fresh after reconnect', () => {
  const el = create({ render() { return '<p class="x">hi</p>'; } });
  document.body.append(el);
  el.remove();
  el.querySelector('p.x').textContent = 'mutated while detached';
  document.body.append(el); // connect runs update(); memo must not skip
  expect(el.querySelector('p.x')?.textContent).toBe('hi');
});

test('a parent update leaves the rendered content of a nested component alone', () => {
  const child = create({ render() { return '<b>child</b>'; } });
  const parent = create({ n: 0, render() { return `<p>${this.n}</p><${child.localName} id="c"></${child.localName}>`; } });
  document.body.append(parent);
  expect(parent.querySelector('#c')?.innerHTML).toBe('<b>child</b>');

  parent.n = 1;
  parent.update(); // the parent's markup holds an empty tag; the child renders itself
  expect(parent.querySelector('p')?.textContent).toBe('1');
  expect(parent.querySelector('#c')?.innerHTML).toBe('<b>child</b>');
  parent.remove();
});

test('a moveBefore() reorder keeps a component connected', () => {
  // The browser fires disconnect + connect on moveBefore() unless the element
  // defines connectedMoveCallback. happy-dom has no moveBefore(), so this pins
  // the contract only; a real move needs a browser.
  let connects = 0;
  const el = create({ onConnect() { connects++; } });
  document.body.append(el);
  expect(typeof el.connectedMoveCallback).toBe('function');
  el.connectedMoveCallback();
  expect(connects).toBe(1);
  expect(el.signal.aborted).toBe(false);
  el.remove();
});

test('update() relabels a focused submit input — its value is a label, not typing', () => {
  const el = create({ label: 'Save', render() { return `<input type="submit" class="s" value="${this.label}">`; } });
  document.body.append(el);
  const submit = /** @type {HTMLInputElement} */ (el.querySelector('input.s'));
  submit.focus();

  el.label = 'Saved';
  el.update();
  expect(submit.value).toBe('Saved');
  el.remove();
});

test('update() applies checked to a focused checkbox — a click is not typing', () => {
  const el = create({ on: false, render() { return `<input type="checkbox" class="c" ${this.on ? 'checked' : ''}>`; } });
  document.body.append(el);
  const box = /** @type {HTMLInputElement} */ (el.querySelector('input.c'));
  box.focus();

  el.on = true; // e.g. another tab ticked it; this tab's focused box must follow
  el.update();
  expect(box.checked).toBe(true);
  el.remove();
});
