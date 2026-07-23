import {
  canTransition,
  validateTransition,
  getAllowedTransitions,
} from '@/lib/services/stateMachine.js';

describe('StateMachineService', () => {
  describe('canTransition', () => {
    it('allows same status (no-op)', () => {
      expect(canTransition('OPEN', 'OPEN')).toBe(true);
      expect(canTransition('CLOSED', 'CLOSED')).toBe(true);
    });

    it('allows OPEN → IN_PROGRESS', () => {
      expect(canTransition('OPEN', 'IN_PROGRESS')).toBe(true);
    });

    it('allows OPEN → CANCELLED', () => {
      expect(canTransition('OPEN', 'CANCELLED')).toBe(true);
    });

    it('allows IN_PROGRESS → RESOLVED', () => {
      expect(canTransition('IN_PROGRESS', 'RESOLVED')).toBe(true);
    });

    it('allows IN_PROGRESS → CANCELLED', () => {
      expect(canTransition('IN_PROGRESS', 'CANCELLED')).toBe(true);
    });

    it('allows RESOLVED → CLOSED', () => {
      expect(canTransition('RESOLVED', 'CLOSED')).toBe(true);
    });

    it('rejects OPEN → CLOSED', () => {
      expect(canTransition('OPEN', 'CLOSED')).toBe(false);
    });

    it('rejects OPEN → RESOLVED', () => {
      expect(canTransition('OPEN', 'RESOLVED')).toBe(false);
    });

    it('rejects RESOLVED → OPEN', () => {
      expect(canTransition('RESOLVED', 'OPEN')).toBe(false);
    });

    it('rejects CLOSED → any other status', () => {
      expect(canTransition('CLOSED', 'OPEN')).toBe(false);
      expect(canTransition('CLOSED', 'IN_PROGRESS')).toBe(false);
      expect(canTransition('CLOSED', 'RESOLVED')).toBe(false);
      expect(canTransition('CLOSED', 'CANCELLED')).toBe(false);
    });

    it('rejects CANCELLED → any other status', () => {
      expect(canTransition('CANCELLED', 'OPEN')).toBe(false);
      expect(canTransition('CANCELLED', 'IN_PROGRESS')).toBe(false);
      expect(canTransition('CANCELLED', 'RESOLVED')).toBe(false);
      expect(canTransition('CANCELLED', 'CLOSED')).toBe(false);
    });
  });

  describe('validateTransition', () => {
    it('does not throw for valid transitions', () => {
      expect(() => validateTransition('OPEN', 'IN_PROGRESS')).not.toThrow();
      expect(() => validateTransition('OPEN', 'CANCELLED')).not.toThrow();
      expect(() => validateTransition('IN_PROGRESS', 'RESOLVED')).not.toThrow();
      expect(() => validateTransition('RESOLVED', 'CLOSED')).not.toThrow();
      expect(() => validateTransition('OPEN', 'OPEN')).not.toThrow();
    });

    it('throws for invalid transitions', () => {
      expect(() => validateTransition('OPEN', 'CLOSED')).toThrow(
        'Invalid status transition from OPEN to CLOSED'
      );
      expect(() => validateTransition('OPEN', 'RESOLVED')).toThrow(
        'Invalid status transition from OPEN to RESOLVED'
      );
      expect(() => validateTransition('RESOLVED', 'OPEN')).toThrow(
        'Invalid status transition from RESOLVED to OPEN'
      );
      expect(() => validateTransition('CLOSED', 'OPEN')).toThrow(
        'Invalid status transition from CLOSED to OPEN'
      );
      expect(() => validateTransition('CANCELLED', 'IN_PROGRESS')).toThrow(
        'Invalid status transition from CANCELLED to IN_PROGRESS'
      );
    });
  });

  describe('getAllowedTransitions', () => {
    it('returns allowed next statuses', () => {
      expect(getAllowedTransitions('OPEN')).toEqual(['IN_PROGRESS', 'CANCELLED']);
      expect(getAllowedTransitions('IN_PROGRESS')).toEqual(['RESOLVED', 'CANCELLED']);
      expect(getAllowedTransitions('RESOLVED')).toEqual(['CLOSED']);
      expect(getAllowedTransitions('CLOSED')).toEqual([]);
      expect(getAllowedTransitions('CANCELLED')).toEqual([]);
    });
  });
});
