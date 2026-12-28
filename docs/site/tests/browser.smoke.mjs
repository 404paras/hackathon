import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages } from '../src/content.ts';
import { endpoints } from '../src/api.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(check) {
  for (let attempt = 0; attempt < 100; attempt++) {
    try { if (await check()) return; } catch { /* Service may still be starting. */ }
    await sleep(100);
  }
  throw new Error('Timed out waiting for browser or preview readiness.');
}

test('production docs render, navigate, search, and fit mobile Chrome', { timeout: 45000 }, async () => {
  const profile = mkdtempSync(join(tmpdir(), 'brainarcade-docs-smoke-'));
  const chromePath = process.env.CHROME_PATH ?? (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
  const processes = [
    spawn(process.execPath, ['client/node_modules/vite/bin/vite.js', 'preview', '--config', 'client/vite.docs.config.ts', '--host', '127.0.0.1', '--port', '4176', '--strictPort'], { cwd: root, stdio: 'ignore' }),
    spawn(chromePath, ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=9228', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' }),
  ];
  const processErrors = [];
  for (const process of processes) process.on('error', (error) => processErrors.push(error));
  let socket;
  try {
    await waitFor(async () => {
      if (processErrors.length) throw processErrors[0];
      return (await fetch('http://127.0.0.1:4176/hackathon/')).ok && (await fetch('http://127.0.0.1:9228/json/list')).ok;
    });
    const targets = await (await fetch('http://127.0.0.1:9228/json/list')).json();
    socket = new WebSocket(targets[0].webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
    let nextId = 0;
    const pending = new Map();
    const runtimeErrors = [];
    const failedRequests = [];
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const request = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) request.reject(message.error); else request.resolve(message.result);
      }
      if (message.method === 'Runtime.exceptionThrown') runtimeErrors.push(message.params.exceptionDetails);
      if (message.method === 'Network.responseReceived' && message.params.response.status >= 400) failedRequests.push(message.params.response.url);
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async (expression) => {
      const response = await send('Runtime.evaluate', { expression, returnByValue: true });
      assert.equal(response.exceptionDetails, undefined);
      return response.result.value;
    };
    await send('Runtime.enable');
    await send('Network.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: 'http://127.0.0.1:4176/hackathon/#overview' });
    await waitFor(async () => (await evaluate('document.title')).includes('Learn. Play. Prove.'));
    for (const page of pages) {
      await evaluate(`location.hash=${JSON.stringify(page.id)}`);
      await waitFor(async () => await evaluate('document.querySelector("h1")?.textContent') === page.title);
      await waitFor(async () => await evaluate('document.title') === `${page.title} — BrainArcade Docs`);
      assert.equal(await evaluate('document.querySelectorAll(".doc-section").length'), page.sections.length);
    }
    await evaluate('location.hash="api-reference"');
    await waitFor(async () => await evaluate('document.querySelectorAll(".endpoint").length') === endpoints.length);
    await evaluate('document.querySelector("#api-filter").focus()');
    await send('Input.insertText', { text: '/notes' });
    await waitFor(async () => await evaluate('document.querySelectorAll(".endpoint").length') === 1);
    await evaluate('document.querySelector("#docs-search").focus()');
    await send('Input.insertText', { text: 'BYOK' });
    await waitFor(async () => await evaluate('document.querySelectorAll(".search-results a").length') > 0);
    await evaluate('document.querySelector(".search-results a").click()');
    await waitFor(async () => await evaluate('document.querySelector("#docs-search").value') === '');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    for (const page of pages) {
      await evaluate(`location.hash=${JSON.stringify(page.id)}`);
      await waitFor(async () => await evaluate('document.querySelector("h1")?.textContent') === page.title);
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `Overflow: ${page.id}`);
    }
    await evaluate('document.querySelector(".menu-button").click()');
    await waitFor(async () => await evaluate('document.querySelector(".menu-button").getAttribute("aria-expanded")') === 'true');
    assert.equal(await evaluate('document.querySelector(".menu-button").getAttribute("aria-expanded")'), 'true');
    await evaluate(`document.querySelector(${JSON.stringify('.sidebar nav a[href="#architecture"]')}).click()`);
    await waitFor(async () => await evaluate('document.querySelector(".menu-button").getAttribute("aria-expanded")') === 'false');
    assert.equal(await evaluate('document.querySelectorAll("svg[role=img]").length'), 3);
    await send('Page.navigate', { url: 'http://127.0.0.1:4176/hackathon/docs.html' });
    await waitFor(async () => await evaluate('location.hash') === '#overview');
    await waitFor(async () => (await evaluate('document.title')).includes('Learn. Play. Prove.'));
    assert.deepEqual(runtimeErrors, []);
    assert.deepEqual(failedRequests, []);
  } finally {
    socket?.close();
    for (const process of processes) process.kill('SIGTERM');
    await sleep(500);
    rmSync(profile, { recursive: true, force: true });
  }
});