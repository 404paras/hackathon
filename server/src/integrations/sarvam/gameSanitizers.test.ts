import { describe, expect, it } from 'vitest';
import { GAME_FORMAT_CONFIG } from '../../config/constants.js';
import {
  sanitizeClozeBlitz,
  sanitizeMemoryPairs,
  sanitizeMythBuster,
  sanitizePipelineBuilder,
  sanitizeSortRush,
  sanitizeTopicGame,
  sanitizeZinePage,
} from './gameSanitizers.js';

describe('gameSanitizers', () => {
  describe('sanitizeSortRush', () => {
    it('accepts valid buckets and items and drops mismatched bucket items', () => {
      const result = sanitizeSortRush({
        instructions: 'Sort these!',
        buckets: [
          { name: 'Supervised', hint: 'Uses labels' },
          { name: 'Unsupervised', hint: 'Finds patterns' },
        ],
        items: [
          { term: 'Linear Regression', bucket: 'Supervised', explanation: 'Predicts continuous labels' },
          { term: 'K-Means', bucket: 'Unsupervised', explanation: 'Clusters unlabeled points' },
          { term: 'Decision Tree', bucket: 'Supervised', explanation: 'Splits by labeled target' },
          { term: 'PCA', bucket: 'Unsupervised', explanation: 'Reduces dimensions' },
          { term: 'Bogus', bucket: 'NonExistent', explanation: 'Should be filtered out' },
        ],
      });

      expect(result).not.toBeNull();
      expect(result?.buckets).toHaveLength(2);
      expect(result?.items).toHaveLength(4);
      expect(result?.items.some((i) => i.term === 'Bogus')).toBe(false);
    });

    it('returns null when fewer than 4 valid items remain or fewer than 2 buckets', () => {
      expect(
        sanitizeSortRush({
          buckets: [{ name: 'OnlyOne', hint: '' }],
          items: [
            { term: 'A', bucket: 'OnlyOne' },
            { term: 'B', bucket: 'OnlyOne' },
            { term: 'C', bucket: 'OnlyOne' },
            { term: 'D', bucket: 'OnlyOne' },
          ],
        })
      ).toBeNull();

      expect(
        sanitizeSortRush({
          buckets: [{ name: 'A' }, { name: 'B' }],
          items: [{ term: '1', bucket: 'A' }],
        })
      ).toBeNull();
    });
  });

  describe('sanitizePipelineBuilder', () => {
    it('accepts a valid step permutation', () => {
      const result = sanitizePipelineBuilder({
        steps: [
          { id: 's1', text: 'Forward pass', hint: 'Compute predictions' },
          { id: 's2', text: 'Compute loss', hint: 'Measure error' },
          { id: 's3', text: 'Backpropagate', hint: 'Update weights' },
        ],
        correctOrder: ['s1', 's2', 's3'],
      });

      expect(result).not.toBeNull();
      expect(result?.correctOrder).toEqual(['s1', 's2', 's3']);
    });

    it('rejects non-permutation correctOrder or duplicate step ids', () => {
      expect(
        sanitizePipelineBuilder({
          steps: [
            { id: 's1', text: 'Step 1' },
            { id: 's2', text: 'Step 2' },
            { id: 's3', text: 'Step 3' },
          ],
          correctOrder: ['s1', 's2', 's2'],
        })
      ).toBeNull();

      expect(
        sanitizePipelineBuilder({
          steps: [
            { id: 's1', text: 'Step 1' },
            { id: 's1', text: 'Duplicate' },
            { id: 's3', text: 'Step 3' },
          ],
          correctOrder: ['s1', 's1', 's3'],
        })
      ).toBeNull();
    });
  });

  describe('sanitizeMythBuster', () => {
    it('coerces non-true values strictly to false and requires at least 4 statements', () => {
      const result = sanitizeMythBuster({
        statements: [
          { claim: 'Claim 1', isTrue: true, explanation: 'Yes' },
          { claim: 'Claim 2', isTrue: 'true', explanation: 'String is not boolean true' },
          { claim: 'Claim 3', isTrue: false, explanation: 'No' },
          { claim: 'Claim 4', isTrue: true, explanation: 'Yes' },
        ],
      });

      expect(result).not.toBeNull();
      expect(result?.statements.map((s) => s.isTrue)).toEqual([true, false, false, true]);
      expect(sanitizeMythBuster({ statements: [{ claim: 'Only one', isTrue: true }] })).toBeNull();
    });
  });

  describe('sanitizeClozeBlitz', () => {
    it('injects missing answer into options and validates segments === blanks + 1', () => {
      const valid = sanitizeClozeBlitz({
        segments: ['A ', ' learns from ', ' to reduce error.'],
        blanks: [
          { answer: 'neural network', options: ['database', 'router'], explanation: 'Core model' },
          { answer: 'gradients', options: ['gradients', 'pixels'], explanation: 'Direction of descent' },
        ],
      });

      expect(valid).not.toBeNull();
      expect(valid?.blanks[0].options[0]).toBe('neural network');

      const mismatched = sanitizeClozeBlitz({
        segments: ['Only two segments', 'not three'],
        blanks: [
          { answer: 'a', options: ['a', 'b'] },
          { answer: 'c', options: ['c', 'd'] },
        ],
      });
      expect(mismatched).toBeNull();
    });
  });

  describe('sanitizeMemoryPairs', () => {
    it('requires at least 3 complete term/definition pairs', () => {
      const valid = sanitizeMemoryPairs({
        pairs: [
          { term: 'Epoch', definition: 'One full pass over training data' },
          { term: 'Loss', definition: 'Numeric measure of prediction error' },
          { term: 'Bias', definition: 'Learnable offset added to neuron sum' },
        ],
      });
      expect(valid?.pairs).toHaveLength(3);

      expect(
        sanitizeMemoryPairs({
          pairs: [
            { term: 'Only1', definition: 'Def1' },
            { term: 'Only2', definition: '' },
          ],
        })
      ).toBeNull();
    });
  });

  describe('sanitizeTopicGame & sanitizeZinePage', () => {
    it('wraps valid format with canonical timeLimitSec and falls back to 4-panel zine on partial input', () => {
      const wrapped = sanitizeTopicGame('memory-pairs', {
        title: 'Backprop Pairs',
        pairs: [
          { term: 'A', definition: '1' },
          { term: 'B', definition: '2' },
          { term: 'C', definition: '3' },
        ],
      });
      expect(wrapped?.format).toBe('memory-pairs');
      expect(wrapped?.timeLimitSec).toBe(GAME_FORMAT_CONFIG['memory-pairs'].timeLimitSec);
      expect(wrapped?.title).toBe('Backprop Pairs');

      const fallbackZine = sanitizeZinePage({ panels: [{ panelTitle: 'Only 1' }] }, 'Transformers');
      expect(fallbackZine.panels).toHaveLength(4);
      expect(fallbackZine.zineTitle).toContain('Transformers');
    });
  });
});
