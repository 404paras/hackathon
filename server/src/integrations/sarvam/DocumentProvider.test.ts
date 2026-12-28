import { describe, expect, it, vi } from 'vitest';
import { validateNotesFile } from '../../routes/notesRoutes.js';
import { SarvamDocumentProvider } from './DocumentProvider.js';

function createMockDocAi() {
  const parse = vi.fn();
  const getStatus = vi.fn();
  const getResults = vi.fn();
  const provider = new SarvamDocumentProvider({
    pollIntervalMs: 1,
    maxWaitMs: 25,
    sleep: async () => {},
    clientFactory: () => ({ docAi: { parse, getStatus, getResults } }) as never,
  });
  return { parse, getStatus, getResults, provider };
}

describe('SarvamDocumentProvider & notes upload validation', () => {
  it('polls until completed and stitches pages + blocks in reading order', async () => {
    const { parse, getStatus, getResults, provider } = createMockDocAi();
    parse.mockResolvedValue({ job_id: 'job_123', status: 'pending' });
    getStatus
      .mockResolvedValueOnce({ job_id: 'job_123', status: 'running' })
      .mockResolvedValueOnce({ job_id: 'job_123', status: 'completed' });
    getResults.mockResolvedValue({
      type: 'digitise',
      documents: [
        {
          pages: [
            {
              page_num: 2,
              blocks: [{ reading_order: 1, text: 'Page two explains Raft leader election and log replication.' }],
            },
            {
              page_num: 1,
              blocks: [
                { reading_order: 2, text: 'Second paragraph covers quorum reads and split-brain safety.' },
                { reading_order: 1, text: 'First heading: Distributed Consensus Fundamentals.' },
              ],
            },
          ],
        },
      ],
    });

    const result = await provider.extractText({
      buffer: Buffer.alloc(128, 1),
      filename: 'lecture.pdf',
      mimeType: 'application/pdf',
      language: 'hi-IN',
      contentType: 'handwritten',
    });

    expect(parse).toHaveBeenCalledTimes(1);
    expect(getStatus).toHaveBeenCalledTimes(2);
    expect(result.jobId).toBe('job_123');
    expect(result.pageCount).toBe(2);
    expect(result.text.indexOf('First heading')).toBeLessThan(
      result.text.indexOf('Second paragraph')
    );
    expect(result.text.indexOf('Second paragraph')).toBeLessThan(
      result.text.indexOf('Page two explains')
    );
  });

  it('throws 422 NOTES_PARSE_FAILED when DocAI marks a job as failed', async () => {
    const { parse, getStatus, provider } = createMockDocAi();
    parse.mockResolvedValue({ job_id: 'job_bad', status: 'pending' });
    getStatus.mockResolvedValue({ job_id: 'job_bad', status: 'failed' });

    await expect(
      provider.extractText({
        buffer: Buffer.alloc(128, 1),
        filename: 'broken.pdf',
        mimeType: 'application/pdf',
      })
    ).rejects.toMatchObject({ statusCode: 422, code: 'NOTES_PARSE_FAILED' });
  });

  it('throws 422 NOTES_UNREADABLE when extracted text is too short', async () => {
    const { parse, getResults, provider } = createMockDocAi();
    parse.mockResolvedValue({ job_id: 'job_blank', status: 'completed' });
    getResults.mockResolvedValue({
      type: 'digitise',
      documents: [{ pages: [{ page_num: 1, blocks: [{ reading_order: 1, text: 'Hi' }] }] }],
    });

    await expect(
      provider.extractText({
        buffer: Buffer.alloc(128, 1),
        filename: 'blank.png',
        mimeType: 'image/png',
      })
    ).rejects.toMatchObject({ statusCode: 422, code: 'NOTES_UNREADABLE' });
  });

  it('throws 504 NOTES_PARSE_TIMEOUT when polling exceeds the deadline', async () => {
    const parse = vi.fn().mockResolvedValue({ job_id: 'job_slow', status: 'pending' });
    const getStatus = vi.fn().mockResolvedValue({ job_id: 'job_slow', status: 'running' });
    const provider = new SarvamDocumentProvider({
      pollIntervalMs: 1,
      maxWaitMs: 0,
      sleep: async () => {},
      clientFactory: () => ({ docAi: { parse, getStatus, getResults: vi.fn() } }) as never,
    });

    await expect(
      provider.extractText({
        buffer: Buffer.alloc(128, 1),
        filename: 'huge.pdf',
        mimeType: 'application/pdf',
      })
    ).rejects.toMatchObject({ statusCode: 504, code: 'NOTES_PARSE_TIMEOUT' });
  });

  it('strictly allows only PDF, JPG, and PNG uploads in validateNotesFile', () => {
    expect(validateNotesFile('application/pdf', 'notes.pdf')).toBe(true);
    expect(validateNotesFile('image/jpeg', 'board.jpg')).toBe(true);
    expect(validateNotesFile('image/jpeg', 'board.jpeg')).toBe(true);
    expect(validateNotesFile('image/png', 'diagram.png')).toBe(true);

    expect(validateNotesFile('text/html', 'evil.html')).toBe(false);
    expect(validateNotesFile('image/svg+xml', 'xss.svg')).toBe(false);
    expect(validateNotesFile('application/pdf', 'spoof.exe')).toBe(false);
    expect(validateNotesFile('application/javascript', 'script.js')).toBe(false);
  });
});
