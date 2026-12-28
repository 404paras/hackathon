import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { pages } from './content.ts';
import { diagrams } from './diagrams.ts';
import { endpoints } from './api.ts';
import { parseRoute, searchDocumentation, sourceUrl } from './navigation.ts';
import type { Block, Diagram } from './types.ts';
import './style.css';

function ArchitectureDiagram({ diagram }: { diagram: Diagram }) {
  // Snake layout keeps connected steps close; the relationship list remains the accessible source of detail.
  const position = (index: number) => ({ x: (index < 3 ? index : 5 - index) * 300 + 20, y: index < 3 ? 30 : 220 });
  return <figure className="diagram">
    <div className="diagram-scroll" tabIndex={0} aria-label={`${diagram.title}: scrollable diagram`}>
      <svg viewBox="0 0 920 380" role="img" aria-labelledby={`${diagram.id}-title ${diagram.id}-desc`}>
        <title id={`${diagram.id}-title`}>{diagram.title}</title>
        <desc id={`${diagram.id}-desc`}>{diagram.caption}</desc>
        <defs><marker id={`${diagram.id}-arrow`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8" fill="#343434" /></marker></defs>
        {diagram.edges.map((edge, index) => {
          const from = position(diagram.nodes.findIndex((node) => node.id === edge.from));
          const to = position(diagram.nodes.findIndex((node) => node.id === edge.to));
          const horizontal = from.y === to.y;
          const forward = to.x > from.x;
          const x1 = horizontal ? from.x + (forward ? 260 : 0) : from.x + 130;
          const x2 = horizontal ? to.x + (forward ? 0 : 260) : to.x + 130;
          const y1 = horizontal ? from.y + 60 : from.y + (to.y > from.y ? 120 : 0);
          const y2 = horizontal ? to.y + 60 : to.y + (to.y > from.y ? 0 : 120);
          return <g key={index} aria-hidden="true"><path d={`M${x1},${y1} L${x2},${y2}`} stroke="#343434" strokeWidth="2" fill="none" markerEnd={`url(#${diagram.id}-arrow)`} /></g>;
        })}
        {diagram.nodes.map((node, index) => {
          const { x, y } = position(index);
          return <g key={node.id} transform={`translate(${x},${y})`}>
            <rect width="260" height="120" rx="12" fill={['#ffe866', '#ddd6fe', '#a7f3d0'][index % 3]} stroke="#171717" strokeWidth="2" />
            <text x="16" y="28" fontSize="12" fontFamily="monospace">{String(index + 1).padStart(2, '0')}</text>
            <text x="16" y="57" fontSize="17" fontWeight="700">{node.title}</text>
            <text x="16" y="87" fontSize="12">{node.detail}</text>
          </g>;
        })}
      </svg>
    </div>
    <figcaption><strong>{diagram.title}.</strong> {diagram.caption}</figcaption>
    <details><summary>Read diagram relationships</summary><ul>{diagram.edges.map((edge, index) => <li key={index}>{diagram.nodes.find((node) => node.id === edge.from)?.title} → {diagram.nodes.find((node) => node.id === edge.to)?.title}: {edge.label}</li>)}</ul></details>
  </figure>;
}

function ApiReference() {
  const [filter, setFilter] = useState('');
  const filtered = endpoints.filter((endpoint) => Object.values(endpoint).join(' ').toLowerCase().includes(filter.toLowerCase()));
  return <div>
    <label className="field-label" htmlFor="api-filter">Filter endpoint contracts</label>
    <input id="api-filter" type="search" placeholder="Try /notes, POST, or quiz…" value={filter} onChange={(event) => setFilter(event.target.value)} />
    <p className="muted" role="status">{filtered.length} of {endpoints.length} endpoints</p>
    {filtered.map((endpoint) => <article className="endpoint" key={`${endpoint.method} ${endpoint.path}`}>
      <h3><span className={`method ${endpoint.method.toLowerCase()}`}>{endpoint.method}</span> <code>{endpoint.path}</code></h3>
      <dl><dt>Access</dt><dd>{endpoint.auth}</dd><dt>Request</dt><dd>{endpoint.request}</dd><dt>Response</dt><dd><code>{endpoint.response}</code></dd><dt>Behavior</dt><dd>{endpoint.notes}</dd></dl>
    </article>)}
    {!filtered.length && <p>No matching endpoints. Try a shorter query.</p>}
  </div>;
}

function ContentBlock({ block }: { block: Block }) {
  switch (block.kind) {
    case 'text': return <p>{block.text}</p>;
    case 'list': return <ul className="prose-list">{block.items.map((item) => <li key={item}>{item}</li>)}</ul>;
    case 'note': return <aside className="note"><strong>{block.title}</strong><p>{block.text}</p></aside>;
    case 'code': return <div className="code-block"><div>{block.language}</div><pre tabIndex={0}><code>{block.text}</code></pre></div>;
    case 'table': return <div className="table-scroll" tabIndex={0} aria-label="Scrollable reference table"><table><thead><tr>{block.headings.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead><tbody>{block.rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => cellIndex === 0 ? <th key={cellIndex} scope="row">{cell}</th> : <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div>;
    case 'diagram': {
      const diagram = diagrams.find((item) => item.id === block.id);
      return diagram ? <ArchitectureDiagram diagram={diagram} /> : null;
    }
    case 'api': return <ApiReference />;
  }
}

function Documentation() {
  const [hash, setHash] = useState(window.location.hash);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const { page, sectionId, notFound } = parseRoute(hash, pages);
  const results = searchDocumentation(query, pages, endpoints, diagrams);
  const groups = [...new Set(pages.map((item) => item.group))];
  const index = pages.indexOf(page);

  useEffect(() => {
    const update = () => { setHash(window.location.hash); setMenuOpen(false); setQuery(''); };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  useEffect(() => {
    document.title = `${page.title} — BrainArcade Docs`;
    const target = document.getElementById(sectionId ?? 'page-title');
    target?.scrollIntoView({ block: 'start' });
    if (hash) target?.focus({ preventScroll: true });
  }, [page.id, sectionId, hash]);

  return <>
    <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}>Skip to content</a>
    <header className="topbar">
      <a className="brand" href="#overview"><img className="brand-mark" src="./favicon.svg" alt="" aria-hidden="true" /><span>BrainArcade <small>Engineering field guide</small></span></a>
      <div className="top-links"><a href="https://brain-arcade-sigma.vercel.app">Try the app ↗</a><a href="https://github.com/404paras/hackathon">GitHub ↗</a><button className="menu-button" aria-expanded={menuOpen} aria-controls="sidebar" onClick={() => setMenuOpen(!menuOpen)}>Menu</button></div>
    </header>
    <div className="layout">
      <aside id="sidebar" className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <label className="field-label" htmlFor="docs-search">Search documentation</label>
        <input id="docs-search" type="search" placeholder="Architecture, BYOK, XP…" value={query} onChange={(event) => setQuery(event.target.value)} />
        {query.trim() && <div className="search-results"><p role="status">{results.length} matching sections</p>{results.map((result) => <a key={`${result.page.id}/${result.section.id}`} href={`#${result.page.id}/${result.section.id}`} onClick={() => setQuery('')}><strong>{result.section.title}</strong><small>{result.page.title}</small></a>)}{!results.length && <p>Try a different term or fewer words.</p>}</div>}
        <nav aria-label="Documentation pages">{groups.map((group) => <div className="nav-group" key={group}><h2>{group}</h2>{pages.filter((item) => item.group === group).map((item) => <a key={item.id} href={`#${item.id}`} aria-current={item.id === page.id ? 'page' : undefined}>{item.title}</a>)}</div>)}</nav>
      </aside>
      <main id="main-content" tabIndex={-1}>
        <div className="breadcrumb">Documentation / {page.group}</div>
        {notFound && <aside className="note"><strong>Page not found</strong><p>The link does not match a documentation page. Here is the overview; choose a page from the navigation.</p></aside>}
        <div className="page-heading"><span className="eyebrow">BrainArcade field notes · {String(index + 1).padStart(2, '0')}</span><h1 id="page-title" tabIndex={-1}>{page.title}</h1><p className="lead">{page.summary}</p></div>
        {page.id === 'overview' && <div className="reader-cards">{[['user-guide', 'For learners', 'Find your next step.'], ['architecture', 'For builders', 'Trace the system.'], ['api-reference', 'For integrators', 'Inspect every contract.']].map(([id, title, detail]) => <a href={`#${id}`} key={id}><strong>{title} ↗</strong><span>{detail}</span></a>)}</div>}
        <nav className="mobile-toc" aria-label="On this page"><strong>On this page</strong>{page.sections.map((section) => <a key={section.id} href={`#${page.id}/${section.id}`}>{section.title}</a>)}</nav>
        {page.sections.map((section) => <section className="doc-section" id={section.id} tabIndex={-1} key={`${page.id}/${section.id}`}>
          <h2><a href={`#${page.id}/${section.id}`}>{section.title}<span className="anchor" aria-hidden="true"> #</span></a></h2>
          {section.blocks.map((block, blockIndex) => <ContentBlock key={blockIndex} block={block} />)}
          {!!section.sources?.length && <details className="sources"><summary>View implementation evidence ({section.sources.length})</summary><ul>{section.sources.map((source) => <li key={source}><a href={sourceUrl(source)}>{source}</a></li>)}</ul></details>}
        </section>)}
        <nav className="page-navigation" aria-label="Previous and next pages">{index > 0 ? <a href={`#${pages[index - 1].id}`}><small>← Previous</small>{pages[index - 1].title}</a> : <span />}{index < pages.length - 1 && <a href={`#${pages[index + 1].id}`}><small>Next →</small>{pages[index + 1].title}</a>}</nav>
        <footer className="footer">Built for understanding, not just showcasing. <a href={sourceUrl('docs/site/src/content.ts')}>View documentation source ↗</a></footer>
      </main>
      <aside className="toc"><nav aria-label="On this page"><h2>On this page</h2>{page.sections.map((section) => <a key={section.id} href={`#${page.id}/${section.id}`} aria-current={section.id === sectionId ? 'location' : undefined}>{section.title}</a>)}</nav><p>Diagrams include text descriptions. Source links show the repository’s default-branch version.</p></aside>
    </div>
  </>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><Documentation /></StrictMode>);