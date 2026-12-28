import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pages } from '../src/content.ts';
import { diagrams } from '../src/diagrams.ts';
import { endpoints } from '../src/api.ts';
import { parseRoute, searchDocumentation, sourceUrl } from '../src/navigation.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));

test('page, section, and diagram references are unique and complete', () => {
  assert.equal(new Set(pages.map((page) => page.id)).size, pages.length);
  assert.equal(new Set(diagrams.map((diagram) => diagram.id)).size, diagrams.length);
  for (const page of pages) {
    assert.ok(page.title && page.summary && page.sections.length);
    assert.equal(new Set(page.sections.map((section) => section.id)).size, page.sections.length);
    for (const section of page.sections) {
      assert.ok(section.title && section.blocks.length);
      for (const source of section.sources ?? []) assert.ok(existsSync(`${root}${source}`), `Missing source: ${source}`);
      for (const block of section.blocks) {
        if (block.kind === 'diagram') assert.ok(diagrams.some((diagram) => diagram.id === block.id));
        if (block.kind === 'table') for (const row of block.rows) assert.equal(row.length, block.headings.length);
      }
    }
  }
});

test('all diagrams have accessible descriptions and valid edge targets', () => {
  for (const diagram of diagrams) {
    assert.ok(diagram.caption.length > 80);
    assert.ok(diagram.nodes.length >= 3 && diagram.nodes.length <= 6);
    const ids = new Set(diagram.nodes.map((node) => node.id));
    assert.equal(ids.size, diagram.nodes.length);
    for (const edge of diagram.edges) {
      assert.ok(ids.has(edge.from) && ids.has(edge.to) && edge.label);
    }
  }
});

test('every mounted API endpoint is documented exactly once', () => {
  const routes = `${root}server/src/routes/`;
  const index = readFileSync(`${routes}index.ts`, 'utf8');
  const mounted = [...index.matchAll(/router\.use\('([^']+)',[^;]*?create(\w+)Routes\(/g)];
  const actual = ['GET /api/health'];
  for (const [, prefix, name] of mounted) {
    const file = `${name[0].toLowerCase()}${name.slice(1)}Routes.ts`;
    assert.ok(readdirSync(routes).includes(file));
    const source = readFileSync(`${routes}${file}`, 'utf8');
    for (const [, method, path] of source.matchAll(/router\.(get|post|patch|delete)\(\s*'([^']+)'/g)) actual.push(`${method.toUpperCase()} /api${prefix}${path}`);
  }
  const documented = endpoints.map((endpoint) => `${endpoint.method} ${endpoint.path}`);
  assert.equal(new Set(documented).size, documented.length);
  assert.deepEqual(documented.sort(), actual.sort());
  for (const endpoint of endpoints) assert.ok(endpoint.auth && endpoint.request && endpoint.response && endpoint.notes);
});

test('hash navigation supports direct links and safely handles unknown routes', () => {
  assert.equal(parseRoute('', pages).page.id, 'overview');
  assert.equal(parseRoute('#architecture/backend', pages).sectionId, 'backend');
  assert.equal(parseRoute('#architecture/missing', pages).sectionId, undefined);
  assert.equal(parseRoute('#missing', pages).notFound, true);
  assert.equal(parseRoute('#missing', pages).page.id, 'overview');
  for (const page of pages) for (const section of page.sections) assert.equal(parseRoute(`#${page.id}/${section.id}`, pages).sectionId, section.id);
});

test('search includes API contracts, diagram descriptions, and multiple query words', () => {
  assert.deepEqual(searchDocumentation('   ', pages, endpoints, diagrams), []);
  assert.ok(searchDocumentation('BYOK', pages, endpoints, diagrams).some((result) => result.page.id === 'security'));
  assert.ok(searchDocumentation('/api/notes/parse', pages, endpoints, diagrams).some((result) => result.page.id === 'api-reference'));
  assert.ok(searchDocumentation('TRUST boundaries', pages, endpoints, diagrams).some((result) => result.page.id === 'architecture'));
  assert.deepEqual(searchDocumentation('no-such-documentation-term', pages, endpoints, diagrams), []);
  assert.equal(sourceUrl('server/src/app.ts'), 'https://github.com/404paras/hackathon/blob/HEAD/server/src/app.ts');
});

test('site links, base path, and legacy redirect match GitHub Pages', () => {
  const shell = readFileSync(`${root}docs/site/src/main.tsx`, 'utf8');
  for (const [, id] of shell.matchAll(/href="#([a-z-]+)"/g)) {
    assert.ok(id === 'main-content' || pages.some((page) => page.id === id));
  }
  const config = readFileSync(`${root}client/vite.docs.config.ts`, 'utf8');
  assert.ok(config.includes("base: '/hackathon/'"));
  const legacy = readFileSync(`${root}docs/site/public/docs.html`, 'utf8');
  assert.ok(legacy.includes('url=./#overview'));
  const workflow = readFileSync(`${root}.github/workflows/docs-pages.yml`, 'utf8');
  assert.ok(workflow.includes('npm run docs:test') && workflow.includes('npm run docs:build'));
  assert.ok(workflow.includes("github.event_name != 'pull_request'"));
});

test('documentation uses the application brand icon for its header and favicon', () => {
  assert.equal(readFileSync(`${root}docs/site/public/favicon.svg`, 'utf8'), readFileSync(`${root}client/public/favicon.svg`, 'utf8'));
  const shell = readFileSync(`${root}docs/site/src/main.tsx`, 'utf8');
  assert.ok(shell.includes('className="brand-mark" src="./favicon.svg"'));
  assert.ok(!shell.includes('B★'));
});