'use strict';

const express = require('express');
const { runBenchmarkSuite } = require('../benchmarks/benchmark');

const router = express.Router();

/**
 * POST /api/benchmark
 * Runs controlled, seeded benchmarks on the team algorithms within safe bounds.
 */
router.post('/', (req, res, next) => {
  try {
    const rawConfig = req.body === undefined ? {} : req.body;
    const results = runBenchmarkSuite(rawConfig);
    res.status(200).json(results);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
