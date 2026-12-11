'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');

const { createApp } = require('../app');
const {
  runGreedy,
  runKnapsackDP,
  runBruteForce,
  runAllOptimizations,
} = require('../services/algorithmRunner');
const {
  ValidationError,
  DEFAULT_MAX_BRUTE_FORCE_CAMPAIGNS,
} = require('../services/validation');
const { BENCHMARK_LIMITS, generateCampaignDataset } = require('../benchmarks/benchmark');

async function startTestServer(options = {}) {
  const app = createApp(options);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

function assertConsistentAlgorithmShape(result, expectedAlgorithm, budget) {
  assert.equal(result.algorithm, expectedAlgorithm);
  assert.ok(Array.isArray(result.selectedCampaigns));
  assert.ok(Array.isArray(result.selectedCampaignIds));
  assert.equal(result.selectedCampaigns.length, result.selectedCampaignIds.length);
  assert.equal(typeof result.totalCost, 'number');
  assert.equal(typeof result.totalRevenue, 'number');
  assert.equal(typeof result.unusedBudget, 'number');
  assert.equal(result.unusedBudget, result.remainingBudget);
  assert.equal(result.totalCost + result.unusedBudget, budget);
  assert.ok(result.totalCost <= budget);
  assert.equal(typeof result.budgetUtilization, 'number');
  assert.equal(typeof result.executionTimeMs, 'number');
  assert.ok(result.executionTimeMs >= 0);

  for (const item of result.selectedCampaigns) {
    assert.equal(typeof item.id, 'string');
    assert.equal(typeof item.name, 'string');
    assert.equal(typeof item.cost, 'number');
    assert.equal(typeof item.revenue, 'number');
    assert.equal(typeof item.ratio, 'number');
  }
}

test('1. GET /api/health returns server status and algorithm metadata', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/health`);
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.equal(data.status, 'ok');
    assert.equal(data.service, 'AdPack Backend API');
    assert.deepEqual(data.algorithms, ['brute-force', 'greedy', 'dp']);
    assert.equal(data.bruteForceMaxCampaigns, DEFAULT_MAX_BRUTE_FORCE_CAMPAIGNS);
    assert.equal(typeof data.timestamp, 'string');
    assert.equal(typeof data.uptimeSeconds, 'number');
  } finally {
    await srv.close();
  }
});

test('2. POST /api/optimize solves Assignment Example 2 across all three algorithms', async () => {
  const srv = await startTestServer();
  try {
    const payload = {
      budget: 10,
      campaigns: [
        { id: 'A', name: 'Campaign A', cost: 6, revenue: 10 },
        { id: 'B', name: 'Campaign B', cost: 5, revenue: 6 },
        { id: 'C', name: 'Campaign C', cost: 5, revenue: 6 },
      ],
    };

    const res = await fetch(`${srv.baseUrl}/api/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.equal(data.budget, 10);
    assert.equal(data.campaignCount, 3);
    assert.equal(data.bruteForceAvailable, true);
    assert.equal(data.bruteForceMessage, null);

    assertConsistentAlgorithmShape(data.greedy, 'greedy', 10);
    assertConsistentAlgorithmShape(data.dp, 'dp', 10);
    assertConsistentAlgorithmShape(data.bruteForce, 'brute-force', 10);

    assert.deepEqual(data.greedy.selectedCampaignIds, ['A']);
    assert.equal(data.greedy.totalRevenue, 10);
    assert.equal(data.greedy.unusedBudget, 4);

    assert.deepEqual(data.dp.selectedCampaignIds, ['B', 'C']);
    assert.equal(data.dp.totalRevenue, 12);
    assert.equal(data.dp.unusedBudget, 0);

    assert.deepEqual(data.bruteForce.selectedCampaignIds, ['B', 'C']);
    assert.equal(data.bruteForce.totalRevenue, 12);

    assert.equal(data.comparison.revenueDifference, 2);
    assert.equal(data.comparison.percentageImprovement, 20);
    assert.equal(data.comparison.bruteForceRevenueDifference, 0);
  } finally {
    await srv.close();
  }
});

test('3 & 4. POST /api/optimize rejects invalid request bodies, malformed JSON, and missing fields', async () => {
  const srv = await startTestServer();
  try {
    for (const body of [{}, { budget: 10 }, { campaigns: [] }, []]) {
      const res = await fetch(`${srv.baseUrl}/api/optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      assert.equal(res.status, 400);
      assert.equal(data.error.code, 'VALIDATION_ERROR');
    }

    for (const rawBody of ['{bad json', JSON.stringify('invalid')]) {
      const malformed = await fetch(`${srv.baseUrl}/api/optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: rawBody,
      });
      const malformedData = await malformed.json();
      assert.equal(malformed.status, 400);
      assert.equal(malformedData.error.code, 'INVALID_JSON');
    }
  } finally {
    await srv.close();
  }
});

test('5 & 6. POST /api/optimize handles empty campaign list and zero budget cleanly', async () => {
  const srv = await startTestServer();
  try {
    const emptyRes = await fetch(`${srv.baseUrl}/api/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budget: 50, campaigns: [] }),
    });
    const emptyData = await emptyRes.json();
    assert.equal(emptyRes.status, 200);
    assert.equal(emptyData.greedy.totalRevenue, 0);
    assert.equal(emptyData.dp.totalRevenue, 0);
    assert.equal(emptyData.bruteForce.totalRevenue, 0);
    assert.equal(emptyData.dp.unusedBudget, 50);
    assert.equal(emptyData.comparison.percentageImprovement, null);

    const zeroRes = await fetch(`${srv.baseUrl}/api/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        budget: 0,
        campaigns: [{ id: 'C1', cost: 5, revenue: 10 }],
      }),
    });
    const zeroData = await zeroRes.json();
    assert.equal(zeroRes.status, 200);
    assert.deepEqual(zeroData.greedy.selectedCampaignIds, []);
    assert.deepEqual(zeroData.dp.selectedCampaignIds, []);
    assert.deepEqual(zeroData.bruteForce.selectedCampaignIds, []);
    assert.equal(zeroData.dp.totalRevenue, 0);
    assert.equal(zeroData.dp.budgetUtilization, 0);
  } finally {
    await srv.close();
  }
});

test('7 & 8. Validation rejects duplicate IDs and invalid campaign/budget values', async () => {
  const srv = await startTestServer();
  try {
    const invalidPayloads = [
      { budget: -1, campaigns: [] },
      { budget: 5.5, campaigns: [] },
      { budget: Number.MAX_SAFE_INTEGER + 1, campaigns: [] },
      { budget: 10, campaigns: [null] },
      { budget: 10, campaigns: [{ id: '   ', cost: 2, revenue: 3 }] },
      { budget: 10, campaigns: [{ id: 'A', name: '   ', cost: 2, revenue: 3 }] },
      { budget: 10, campaigns: [{ id: 'A', cost: 0, revenue: 3 }] },
      { budget: 10, campaigns: [{ id: 'A', cost: -3, revenue: 3 }] },
      { budget: 10, campaigns: [{ id: 'A', cost: 2.5, revenue: 3 }] },
      { budget: 10, campaigns: [{ id: 'A', cost: 2, revenue: -1 }] },
      { budget: 10, campaigns: [{ id: 'A', cost: 2, revenue: 1.5 }] },
      {
        budget: 10,
        campaigns: [
          { id: 'DUP', cost: 2, revenue: 4 },
          { id: 'DUP', cost: 3, revenue: 6 },
        ],
      },
      {
        budget: 10,
        campaigns: [
          { id: 'MAX1', cost: 1, revenue: Number.MAX_SAFE_INTEGER },
          { id: 'MAX2', cost: 1, revenue: 1 },
        ],
      },
    ];

    for (const payload of invalidPayloads) {
      const res = await fetch(`${srv.baseUrl}/api/optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      assert.equal(res.status, 400);
      assert.equal(data.error.code, 'VALIDATION_ERROR');
    }
  } finally {
    await srv.close();
  }
});

test('9. Algorithm runner produces consistent structures and matches DP with Brute Force', () => {
  const cases = [
    {
      budget: 5,
      campaigns: [
        { id: 'P', cost: 2, revenue: 3 },
        { id: 'Q', cost: 3, revenue: 4 },
        { id: 'R', cost: 4, revenue: 5 },
      ],
      expectedOptimal: 7,
    },
    {
      budget: 8,
      campaigns: [
        { id: 'M', cost: 3, revenue: 5 },
        { id: 'N', cost: 4, revenue: 6 },
        { id: 'O', cost: 5, revenue: 8 },
      ],
      expectedOptimal: 13,
    },
    {
      budget: 4,
      campaigns: [{ id: 'BIG', cost: 10, revenue: 50 }],
      expectedOptimal: 0,
    },
  ];

  for (const c of cases) {
    const snapshot = JSON.stringify(c.campaigns);
    const out = runAllOptimizations(c.budget, c.campaigns);

    assertConsistentAlgorithmShape(out.greedy, 'greedy', c.budget);
    assertConsistentAlgorithmShape(out.dp, 'dp', c.budget);
    assertConsistentAlgorithmShape(out.bruteForce, 'brute-force', c.budget);

    assert.equal(out.dp.totalRevenue, c.expectedOptimal);
    assert.equal(out.bruteForce.totalRevenue, out.dp.totalRevenue);
    assert.equal(out.comparison.bruteForceRevenueDifference, 0);
    assert.equal(JSON.stringify(c.campaigns), snapshot);
  }
});

test('10. Brute Force rejects direct over-limit calls and API safely skips O(2^n) above limit', async () => {
  const campaigns21 = Array.from(
    { length: DEFAULT_MAX_BRUTE_FORCE_CAMPAIGNS + 1 },
    (_, i) => ({
      id: `CMP-${i + 1}`,
      name: `Campaign ${i + 1}`,
      cost: 2,
      revenue: 5,
    })
  );

  assert.throws(() => runBruteForce(20, campaigns21), ValidationError);

  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budget: 20, campaigns: campaigns21 }),
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.equal(data.bruteForceAvailable, false);
    assert.equal(data.bruteForce, null);
    assert.match(data.bruteForceMessage, /O\(2\^n\)/);
    assert.equal(data.dp.totalRevenue, 50);
    assert.equal(data.greedy.totalRevenue, 50);
  } finally {
    await srv.close();
  }
});

test('11. Error handling enforces DP resource limits, 404 routes, and FRONTEND_ORIGIN CORS', async () => {
  assert.throws(
    () => runKnapsackDP(2_000_000, [{ id: 'A', cost: 5, revenue: 10 }]),
    ValidationError
  );

  const srv = await startTestServer({ frontendOrigin: 'https://adpack-team.vercel.app' });
  try {
    const limitRes = await fetch(`${srv.baseUrl}/api/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        budget: 2_000_000,
        campaigns: [{ id: 'A', cost: 5, revenue: 10 }],
      }),
    });
    const limitData = await limitRes.json();
    assert.equal(limitRes.status, 400);
    assert.equal(limitData.error.code, 'VALIDATION_ERROR');

    const notFoundRes = await fetch(`${srv.baseUrl}/api/unknown-route`);
    const notFoundData = await notFoundRes.json();
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundData.error.code, 'NOT_FOUND');

    const allowedCors = await fetch(`${srv.baseUrl}/api/health`, {
      headers: { Origin: 'https://adpack-team.vercel.app' },
    });
    assert.equal(
      allowedCors.headers.get('access-control-allow-origin'),
      'https://adpack-team.vercel.app'
    );

    const blockedCors = await fetch(`${srv.baseUrl}/api/health`, {
      headers: { Origin: 'https://blocked.example.com' },
    });
    assert.equal(blockedCors.headers.get('access-control-allow-origin'), null);
  } finally {
    await srv.close();
  }
});

test('12. POST /api/benchmark runs reproducible controlled benchmarks and enforces limits', async () => {
  const dataset1 = generateCampaignDataset({ count: 10, seed: 20261211 });
  const dataset2 = generateCampaignDataset({ count: 10, seed: 20261211 });
  assert.deepEqual(dataset1, dataset2);

  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/benchmark`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        seed: 20261211,
        warmupRuns: 1,
        repetitions: 3,
        campaignCounts: [10, 20],
        scalingBudget: 500,
        budgetScalingCampaignCount: 20,
        budgetScalingBudgets: [250],
      }),
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.equal(data.metadata.seed, 20261211);
    assert.equal(data.metadata.bruteForceBenchmarkCap, BENCHMARK_LIMITS.maxBruteForceCampaigns);
    assert.equal(data.comparisons.length, 4);

    // n=10 runs Brute Force; n=20 safely skips Brute Force in benchmarks
    const n10 = data.comparisons.find((c) => c.scenarioId === 'campaign-scaling-10');
    const n20 = data.comparisons.find((c) => c.scenarioId === 'campaign-scaling-20');
    const ex2 = data.comparisons.find((c) => c.scenarioId === 'assignment-example-2');

    assert.equal(n10.bruteForceSkipped, false);
    assert.equal(n10.bruteForceRevenue, n10.dpRevenue);
    assert.equal(n20.bruteForceSkipped, true);
    assert.equal(n20.bruteForceRevenue, null);
    assert.equal(ex2.greedyRevenue, 10);
    assert.equal(ex2.dpRevenue, 12);
    assert.equal(ex2.bruteForceRevenue, 12);

    const badRes = await fetch(`${srv.baseUrl}/api/benchmark`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repetitions: BENCHMARK_LIMITS.maxRepetitions + 1 }),
    });
    const badData = await badRes.json();
    assert.equal(badRes.status, 400);
    assert.equal(badData.error.code, 'VALIDATION_ERROR');
  } finally {
    await srv.close();
  }
});
