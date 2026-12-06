import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  it('returns 0 for an on-time return', () => {
    const dueDate = new Date('2026-12-10T00:00:00.000Z');
    const returnDate = new Date('2026-12-10T00:00:00.000Z');
    expect(calculateFine(dueDate, returnDate, 2)).toBe(0);
  });

  it('returns 0 for an early return', () => {
    const dueDate = new Date('2026-12-10T00:00:00.000Z');
    const returnDate = new Date('2026-12-08T12:00:00.000Z');
    expect(calculateFine(dueDate, returnDate, 2)).toBe(0);
  });

  it('calculates the correct fine for a late return', () => {
    const dueDate = new Date('2026-12-10T00:00:00.000Z');
    const returnDate = new Date('2026-12-13T00:00:00.000Z'); // 3 days late
    expect(calculateFine(dueDate, returnDate, 1.5)).toBe(4.5);
  });

  it('uses the default daily rate when ratePerDay is omitted', () => {
    const dueDate = new Date('2026-12-10T00:00:00.000Z');
    const returnDate = new Date('2026-12-14T00:00:00.000Z'); // 4 days late
    expect(calculateFine(dueDate, returnDate)).toBe(4);
  });

  it('charges a full day for a partial day of lateness', () => {
    const dueDate = new Date('2026-12-10T00:00:00.000Z');
    const returnDate = new Date('2026-12-10T00:01:00.000Z');
    expect(calculateFine(dueDate, returnDate, 1.5)).toBe(1.5);
  });

  it('rejects invalid dates instead of returning a misleading fine', () => {
    expect(() => calculateFine('not-a-date', '2026-12-11')).toThrow(
      'Invalid date provided to calculateFine',
    );
  });
});
