import { test, expect } from 'bun:test';
import { morph } from '../src/morph.js';

test('morph() leaves the value being typed into alone inside a shadow root', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const view = document.createElement('div');
  host.attachShadow({ mode: 'open' }).append(view);
  const render = (/** @type {number} */ n) => `<span>${n}</span><input class="q" value="">`;

  morph(view, render(0));
  const input = /** @type {HTMLInputElement} */ (view.querySelector('input.q'));
  input.focus();
  input.value = 'half-typed';

  morph(view, render(1)); // document.activeElement is the host here, not the input
  expect(input.value).toBe('half-typed');
  expect(view.querySelector('span')?.textContent).toBe('1');

  input.blur();
  morph(view, render(2));
  expect(input.value).toBe(''); // blurred: markup wins
  host.remove();
});
