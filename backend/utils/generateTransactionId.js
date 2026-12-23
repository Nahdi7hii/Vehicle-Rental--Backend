const crypto = require('crypto');

// Simulated transaction id, e.g. TXN-M5X2K9QA-3F9A1C7B
function generateTransactionId() {
  const timePart = Date.now().toString(36).toUpperCase();
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `TXN-${timePart}-${randomPart}`;
}

module.exports = generateTransactionId;
