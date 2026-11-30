// The landing page's own script: auril checking its own source.
// <source-view src="…"> holds a copy of the file in the HTML, so crawlers and
// readers without JavaScript see it. On connect it fetches the same URL the
// browser runs the file from and compares: a match is shown as proof, a
// mismatch replaces the copy with the served file and says so.
// test/site.test.js keeps the copy in index.html equal to the file.
// Repo tooling for the site — not part of the kernel, never vendored.
import { html, AurilElement } from './src/index.js';

class SourceView extends AurilElement {
  /** @type {string | null} */
  #served = null;
  /** @type {'pending' | 'same' | 'differs' | 'failed'} */
  #state = 'pending';

  onConnect() {
    const copy = [...this.querySelectorAll('.l')].map((line) => line.textContent).join('\n');
    fetch(this.getAttribute('src') ?? '', { signal: this.signal })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(String(res.status)))))
      .then((text) => {
        this.#served = text.replace(/\n$/, '');
        this.#state = this.#served === copy ? 'same' : 'differs';
      })
      .catch(() => { this.#state = 'failed'; }) // also an aborted fetch: the element is gone then
      .finally(() => { if (this.isConnected) this.update(); });
  }

  render() {
    // Until the fetch settles, the copy in the HTML stays as it is.
    if (this.#state === 'pending' || this.#state === 'failed') return this.innerHTML;
    const lines = /** @type {string} */ (this.#served).split('\n');
    const status = this.#state === 'same'
      ? html`<p class="check">✓ Identical to the file this page just fetched and runs.</p>`
      : html`<p class="check differs">The copy in this page differed from the served file. Showing the served file.</p>`;
    return html`<pre><code>${lines.map((line) => html`<span class="l">${line}</span>`)}</code></pre>${status}`;
  }
}

customElements.define('source-view', SourceView);
