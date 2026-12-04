export const DEFAULT_FINE_RATE_PER_DAY = 1.0;

/**
 * Pure function to calculate overdue fine for a returned book.
 * Returns 0 if returned on or before the due date.
 */
export function calculateFine(
  dueDate: Date | string,
  returnDate: Date | string,
  ratePerDay: number = DEFAULT_FINE_RATE_PER_DAY,
): number {
  const due = new Date(dueDate);
  const returned = new Date(returnDate);

  if (Number.isNaN(due.getTime()) || Number.isNaN(returned.getTime())) {
    throw new Error('Invalid date provided to calculateFine');
  }

  if (ratePerDay <= 0) {
    return 0;
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const diffMs = returned.getTime() - due.getTime();

  if (diffMs <= 0) {
    return 0;
  }

  const overdueDays = Math.ceil(diffMs / msPerDay);
  return Number((overdueDays * ratePerDay).toFixed(2));
}
