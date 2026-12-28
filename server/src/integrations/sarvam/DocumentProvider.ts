import type { SarvamAIClient } from 'sarvamai';
import type { SupportedLang } from '../../types/domain.js';
import { AppError } from '../../utils/AppError.js';
import type { IDocumentExtractResult, IDocumentProvider } from './interfaces.js';
import { getSarvamClient, mapSarvamError } from './sarvamClient.js';

const DEFAULT_POLL_INTERVAL_MS = 2000;
const DEFAULT_MAX_WAIT_MS = 50_000;
const MIN_EXTRACTED_CHARS = 40;
const MAX_EXTRACTED_CHARS = 12_000;

const TERMINAL_STATUSES = new Set(['completed', 'partially_completed', 'failed', 'rejected']);

function toDocAiLanguage(lang?: SupportedLang): string {
  if (!lang || lang === 'hinglish') return 'en-IN';
  return lang;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface DocumentProviderOptions {
  pollIntervalMs?: number;
  maxWaitMs?: number;
  sleep?: (ms: number) => Promise<void>;
  clientFactory?: () => Pick<SarvamAIClient, 'docAi'>;
}

/**
 * Sarvam Vision / Document Intelligence adapter (SRP).
 * Submits a PDF or photo of lecture/study notes, polls until completion within
 * the edge-proxy timeout budget (50s), and stitches pages + blocks in reading order.
 */
export class SarvamDocumentProvider implements IDocumentProvider {
  private readonly pollIntervalMs: number;
  private readonly maxWaitMs: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly clientFactory: () => Pick<SarvamAIClient, 'docAi'>;

  constructor(options: DocumentProviderOptions = {}) {
    this.pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
    this.maxWaitMs = options.maxWaitMs ?? DEFAULT_MAX_WAIT_MS;
    this.sleep = options.sleep ?? defaultSleep;
    this.clientFactory = options.clientFactory ?? (() => getSarvamClient());
  }

  async extractText(params: {
    buffer: Buffer;
    filename: string;
    mimeType: string;
    language?: SupportedLang;
    contentType?: 'handwritten' | 'mixed' | 'printed';
  }): Promise<IDocumentExtractResult> {
    if (!params.buffer || params.buffer.length < 32) {
      throw new AppError(
        'Uploaded notes file appears empty. Please choose a valid PDF, JPG, or PNG.',
        400,
        'INVALID_NOTES_FILE'
      );
    }

    const client = this.clientFactory();
    const docLanguage = toDocAiLanguage(params.language);

    let jobId: string;
    let status: string;
    try {
      const parsed = await client.docAi.parse(
        {
          file: [
            {
              data: params.buffer,
              filename: params.filename,
              contentType: params.mimeType,
            },
          ],
          language: docLanguage,
          output_format: 'json',
          content_type: params.contentType ?? 'mixed',
        },
        { timeoutInSeconds: 20, maxRetries: 1 }
      );
      jobId = parsed.job_id;
      status = String(parsed.status || 'pending').toLowerCase();
    } catch (err) {
      throw mapSarvamError(err, 'Sarvam Vision document upload');
    }

    const deadline = Date.now() + this.maxWaitMs;
    while (!TERMINAL_STATUSES.has(status)) {
      if (Date.now() >= deadline) {
        throw new AppError(
          'Document parsing took too long for this upload. Try a shorter PDF (1–5 pages) or a single photo.',
          504,
          'NOTES_PARSE_TIMEOUT'
        );
      }
      await this.sleep(this.pollIntervalMs);
      try {
        const poll = await client.docAi.getStatus(
          jobId,
          {},
          { timeoutInSeconds: 10, maxRetries: 1 }
        );
        status = String(poll.status || '').toLowerCase();
      } catch (err) {
        throw mapSarvamError(err, 'Sarvam Vision status polling');
      }
    }

    if (status === 'failed' || status === 'rejected') {
      throw new AppError(
        'Sarvam Vision could not parse that file. Please try another PDF or a clearer photo.',
        422,
        'NOTES_PARSE_FAILED'
      );
    }

    let results;
    try {
      results = await client.docAi.getResults(
        jobId,
        {},
        { timeoutInSeconds: 15, maxRetries: 1 }
      );
    } catch (err) {
      throw mapSarvamError(err, 'Sarvam Vision result retrieval');
    }

    const pageTexts: string[] = [];
    let pageCount = 0;

    if (results.type === 'digitise' && Array.isArray(results.documents)) {
      for (const doc of results.documents) {
        const sortedPages = [...(doc.pages ?? [])].sort(
          (a, b) => (a.page_num ?? 0) - (b.page_num ?? 0)
        );
        for (const page of sortedPages) {
          pageCount++;
          const sortedBlocks = [...(page.blocks ?? [])].sort(
            (a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0)
          );
          const blockTexts = sortedBlocks
            .map((b) => String(b.text || '').trim())
            .filter(Boolean);
          if (blockTexts.length > 0) {
            pageTexts.push(blockTexts.join('\n'));
          }
        }
      }
    }

    const combined = pageTexts.join('\n\n').replace(/\s+\n/g, '\n').trim();
    if (combined.length < MIN_EXTRACTED_CHARS) {
      throw new AppError(
        'Could not read enough text from those notes. Try a clearer, well-lit photo or a text-selectable PDF.',
        422,
        'NOTES_UNREADABLE'
      );
    }

    return {
      text: combined.slice(0, MAX_EXTRACTED_CHARS),
      pageCount: Math.max(1, pageCount),
      jobId,
    };
  }
}
