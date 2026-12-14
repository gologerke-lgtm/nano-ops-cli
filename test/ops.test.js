import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { runDoctor } from '../src/index.js';

const require = createRequire(import.meta.url);
const { createApp } = require('nano-pulse-monitor/src/app.js');

describe('nano-ops-cli unified DevSecOps suite', () => {
  test('runDoctor audits codebase, HTTP headers, endpoints, and latency end-to-end', async () => {
    const server = createApp({ rateLimitMax: 500 });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const { port } = server.address();

    try {
      const report = await runDoctor({
        repoPath: './src',
        targetUrl: `http://127.0.0.1:${port}/health`,
        benchRequests: 20,
        benchConcurrency: 4
      });

      assert.equal(report.passed, true);
      assert.equal(report.codeAudit.totalFindings, 0);
      assert.equal(report.httpAudit.grade, 'A+');
      assert.equal(report.benchmark.totalRequests, 20);
      assert.ok(report.benchmark.reqPerSec > 0);
    } finally {
      server.close();
    }
  });
});
