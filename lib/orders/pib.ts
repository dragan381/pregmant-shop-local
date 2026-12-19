/** BR-013: a PIB is exactly 9 digits. */
export function isPibFormat(pib: string): boolean {
  return /^\d{9}$/.test(pib);
}

/**
 * BR-013: the 9th digit is an ISO 7064 MOD 11,10 check digit over the first 8. Checked as a warning
 * only: a mistyped check digit must never block a real customer's request.
 */
export function hasValidPibChecksum(pib: string): boolean {
  if (!isPibFormat(pib)) return false;
  let product = 10;
  for (let i = 0; i < 8; i++) {
    let sum = (Number(pib[i]) + product) % 10;
    if (sum === 0) sum = 10;
    product = (2 * sum) % 11;
  }
  return (11 - product) % 10 === Number(pib[8]);
}
