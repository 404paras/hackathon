import type { Diagram, Endpoint, Page, Section } from './types.ts';

export function parseRoute(hash: string, pages: Page[]) {
  const [pageId, sectionId] = hash.replace(/^#/, '').split('/');
  const page = pages.find((item) => item.id === pageId);
  return {
    page: page ?? pages[0],
    sectionId: page?.sections.some((item) => item.id === sectionId) ? sectionId : undefined,
    notFound: Boolean(pageId && !page),
  };
}

export function sectionText(section: Section, endpoints: Endpoint[], diagrams: Diagram[]): string {
  return section.blocks.map((block) => {
    switch (block.kind) {
      case 'text': case 'code': return block.text;
      case 'note': return `${block.title} ${block.text}`;
      case 'list': return block.items.join(' ');
      case 'table': return [...block.headings, ...block.rows.flat()].join(' ');
      case 'api': return endpoints.map((endpoint) => Object.values(endpoint).join(' ')).join(' ');
      case 'diagram': {
        const diagram = diagrams.find((item) => item.id === block.id);
        return diagram ? `${diagram.title} ${diagram.caption} ${diagram.nodes.map((node) => `${node.title} ${node.detail}`).join(' ')}` : '';
      }
    }
  }).join(' ');
}

export function searchDocumentation(query: string, pages: Page[], endpoints: Endpoint[], diagrams: Diagram[]) {
  const words = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return pages.flatMap((page) => page.sections.flatMap((section) => {
    const haystack = `${page.title} ${page.summary} ${section.title} ${sectionText(section, endpoints, diagrams)}`.toLocaleLowerCase();
    return words.every((word) => haystack.includes(word)) ? [{ page, section }] : [];
  }));
}

export function sourceUrl(path: string) {
  return `https://github.com/404paras/hackathon/blob/HEAD/${path.split('/').map(encodeURIComponent).join('/')}`;
}