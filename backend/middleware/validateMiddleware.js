const { validationResult } = require('express-validator');

// Runs after express-validator chains and returns a 400 with every problem.
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((err) => ({ field: err.path, message: err.msg }));
  return res.status(400).json({
    success: false,
    message: errors[0].message,
    errors,
  });
};

module.exports = { validate };
