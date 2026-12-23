const ApiError = require('./ApiError');
const { toUtcDateOnly, daysBetween } = require('./dates');

/**
 * Calculates the rental duration and price.
 *
 * Charging rule: the rental is charged per CALENDAR DAY.
 *  - startDate is the pickup day, endDate is the return day.
 *  - totalDays = number of days from pickup to return (return day not charged).
 *    Example: 2025-03-10 -> 2025-03-13 = 3 days.
 *  - Same-day pickup/return is not allowed (minimum rental is 1 day).
 *
 * totalPrice = totalDays x pricePerDay, rounded to 2 decimals.
 */
function calculateRentalPrice(startDate, endDate, pricePerDay) {
  const start = toUtcDateOnly(startDate);
  const end = toUtcDateOnly(endDate);

  if (!start || !end) {
    throw ApiError.badRequest('Start date and end date must be valid dates');
  }

  const totalDays = daysBetween(start, end);
  if (totalDays < 1) {
    throw ApiError.badRequest('Start date must be before end date');
  }

  const price = Number(pricePerDay);
  if (!Number.isFinite(price) || price <= 0) {
    throw ApiError.badRequest('Price per day must be a positive number');
  }

  const totalPrice = Math.round(totalDays * price * 100) / 100;

  return { startDate: start, endDate: end, totalDays, pricePerDay: price, totalPrice };
}

module.exports = calculateRentalPrice;
