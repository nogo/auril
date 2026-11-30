import { test, expect } from 'bun:test';

// The landing page bakes examples/counter/app.js into its HTML, so crawlers and
// readers without JavaScript see the code. site.js compares that copy with the
// served file at runtime; this test stops the copy from drifting in the repo.
test('the source copy in index.html equals examples/counter/app.js', async () => {
  const page = await Bun.file(new URL('../index.html', import.meta.url)).text();
  const file = await Bun.file(new URL('../examples/counter/app.js', import.meta.url)).text();
  const doc = new DOMParser().parseFromString(page, 'text/html');
  const view = doc.querySelector('source-view[src="examples/counter/app.js"]');
  expect(view).not.toBeNull();
  const copy = [...(view?.querySelectorAll('.l') ?? [])].map((line) => line.textContent).join('\n');
  expect(copy).toBe(file.replace(/\n$/, ''));
});

// index.html promises that FRAMEWORK.md, the whole contract, fits in a prompt:
// "under 5,000 words". Past that, change the page, or trim the contract.
test('FRAMEWORK.md stays under the 5,000 words the landing page promises', async () => {
  const text = await Bun.file(new URL('../FRAMEWORK.md', import.meta.url)).text();
  expect(text.split(/\s+/).filter(Boolean).length).toBeLessThan(5000);
});

// README.md shows the same file as its example; it must not drift either.
test('the README example equals examples/counter/app.js', async () => {
  const readme = await Bun.file(new URL('../README.md', import.meta.url)).text();
  const file = await Bun.file(new URL('../examples/counter/app.js', import.meta.url)).text();
  expect(readme).toContain('```js\n' + file.replace(/\n$/, '') + '\n```');
});
