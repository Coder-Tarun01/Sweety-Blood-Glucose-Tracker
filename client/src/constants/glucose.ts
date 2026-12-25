export const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
] as const;

export type TimeSlot = (typeof TIME_SLOTS)[number];

export const SLOT_SHORT_LABELS: Record<TimeSlot, string> = {
  'Morning (fasting)': 'Morning',
  'After breakfast': 'Breakfast',
  'After lunch': 'Lunch',
  'After dinner': 'Dinner',
};

export const GLUCOSE_MIN = 40;
export const GLUCOSE_MAX = 600;
export const MAX_READINGS_PER_DAY = 4;

export const VALIDATION_MESSAGES = {
  glucoseRequired: 'Please enter a glucose value.',
  glucoseRange: 'Value must be a whole number between 40 and 600 mg/dL.',
  maxDailyReadings: 'You can add only 4 readings per day.',
  futureDate: 'Date cannot be in the future.',
  invalidDate: 'Please enter a valid date (YYYY-MM-DD).',
  invalidSlot:
    'Time slot must be one of: Morning (fasting), After breakfast, After lunch, After dinner.',
} as const;

export function duplicateSlotMessage(slot: TimeSlot): string {
  const article = /^[aeiou]/i.test(slot) ? 'an' : 'a';
  return `You already have ${article} ${slot} reading for this date.`;
}
