export interface Diagram {
  id: string;
  title: string;
  caption: string;
  nodes: { id: string; title: string; detail: string }[];
  edges: { from: string; to: string; label: string }[];
}

export interface Endpoint {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  auth: string;
  request: string;
  response: string;
  notes: string;
}

export type Block =
  | { kind: 'text'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'note'; title: string; text: string }
  | { kind: 'code'; language: string; text: string }
  | { kind: 'table'; headings: string[]; rows: string[][] }
  | { kind: 'diagram'; id: string }
  | { kind: 'api' };

export interface Section {
  id: string;
  title: string;
  blocks: Block[];
  sources?: string[];
}

export interface Page {
  id: string;
  group: string;
  title: string;
  summary: string;
  sections: Section[];
}