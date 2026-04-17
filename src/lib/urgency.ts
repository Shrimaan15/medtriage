export function urgencyLabel(score: number) {
  if (score <= 1) return 'Critical';
  if (score === 2) return 'Urgent';
  if (score === 3) return 'High Priority';
  if (score === 4) return 'Moderate';
  return 'Low';
}
