import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { runDoctor } from '../src/doctor.js';

describe('nano-ops-cli doctor', () => {
  test('combines static scan, package audit, HTTP header audit, and benchmark into unified report', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'nano-ops-'));
    await fs.writeFile(
      path.join(tmpDir, 'package.json'),
      JSON.stringify({ name: 'test-app', version: '1.0.0', license: 'MIT' }),
      'utf8'
    );
    await fs.writeFile(
      path.join(tmpDir, 'clean.js'),
      'export const ok = true;\n',
      'utf8'
    );

    const server = http.createServer((req, res) => {
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
        'Content-Security-Policy': "default-src 'self'",
        'Referrer-Policy': 'no-referrer',
        'Permissions-Policy': 'geolocation=()'
      });
      res.end(JSON.stringify({ status: 'ok' }));
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const targetUrl = `http://127.0.0.1:${port}/health`;

    try {
      const report = await runDoctor({
        repoPath: tmpDir,
        targetUrl,
        benchRequests: 10,
        benchConcurrency: 2
      });

      assert.ok(report, 'Expected a unified doctor report');
      assert.ok(report.codeAudit, 'Expected code audit section');
      assert.ok(report.packageAudit, 'Expected package audit section');
      assert.equal(report.packageAudit.score, 100);
      assert.ok(report.httpAudit, 'Expected HTTP audit section');
      assert.equal(typeof report.httpAudit.score, 'number');
      assert.ok(report.benchmark, 'Expected benchmark section');
      assert.equal(typeof report.benchmark.latencyMs.p50, 'number');
    } finally {
      server.close();
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
