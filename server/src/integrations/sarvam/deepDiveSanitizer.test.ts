import { describe, expect, it } from 'vitest';
import { DEEP_DIVE_VERSION, sanitizeDeepDive } from './deepDiveSanitizer.js';

const goodStep = {
  title: 'T',
  explanation: 'E',
  example: 'X',
  keyTakeaway: 'K',
  workedExample: [{ label: 'a', detail: 'b' }, { label: '', detail: 'dropped' }],
  checkpoint: { question: 'Q?', options: ['a', 'b', 'c'], correctIndex: 1, explanation: 'why' },
};

describe('sanitizeDeepDive', () => {
  it('stamps the current version and keeps a valid checkpoint', () => {
    const dd = sanitizeDeepDive({ steps: [goodStep], primer: { whyItMatters: 'because' } });
    expect(dd.version).toBe(DEEP_DIVE_VERSION);
    expect(dd.steps[0].checkpoint?.correctIndex).toBe(1);
    expect(dd.steps[0].workedExample).toHaveLength(1);
    expect(dd.primer?.whyItMatters).toBe('because');
  });

  it('drops checkpoints with the wrong option count or an out-of-range answer', () => {
    const dd = sanitizeDeepDive({
      steps: [
        { ...goodStep, checkpoint: { ...goodStep.checkpoint, options: ['a', 'b'] } },
        { ...goodStep, checkpoint: { ...goodStep.checkpoint, correctIndex: 3 } },
        { ...goodStep, checkpoint: { ...goodStep.checkpoint, correctIndex: '1' } },
      ],
    });
    expect(dd.steps.map((s) => s.checkpoint)).toEqual([undefined, undefined, undefined]);
  });

  it('survives garbage input and caps steps at 6', () => {
    expect(sanitizeDeepDive(null).steps).toEqual([]);
    expect(sanitizeDeepDive({ steps: Array.from({ length: 9 }, () => goodStep) }).steps).toHaveLength(6);
  });

  it('derives flat pitfalls from misconceptions when none are given', () => {
    const dd = sanitizeDeepDive({ steps: [goodStep], misconceptions: [{ myth: 'm', truth: 't' }] });
    expect(dd.commonPitfalls).toEqual(['t']);
  });
});
