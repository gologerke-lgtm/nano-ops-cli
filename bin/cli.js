#!/usr/bin/env node
import { createRequire } from 'node:module';
import { runDoctor } from '../src/doctor.js';
import { scanPath } from 'nano-shield';
import * as recon from 'nano-recon';
const { scanPorts, COMMON_PORTS, auditHttpHeaders, probeEndpoints } = recon;
const inspectTls = recon.inspectTls ?? (async () => null);
const inspectDns = recon.inspectDns ?? (async () => null);
import { runBenchmark } from 'nano-bench';
import { auditPackage } from 'nano-audit';
import { createChaosProxy } from 'nano-chaos';

const require = createRequire(import.meta.url);
async function main() {
const args = process.argv.slice(2);
const cmd = args[0] || 'help';
const rest = args.slice(1);
const jsonOutput = rest.includes('--json');

const getFlag = (names, fallback) => {
  for (const name of names) {
    const idx = rest.indexOf(name);
    if (idx !== -1 && rest[idx + 1] !== undefined) return rest[idx + 1];
  }
  return fallback;
};

function printHelp() {
  console.log(`
🛠️  nano-ops — Unified Zero-Dependency DevSecOps CLI

Usage:
  nano-ops scan [path] [--json]               Static security vulnerability scan (nano-shield)
  nano-ops recon <url|host> [--json]          Ports, TLS expiry, DNS & HTTP header audit (nano-recon)
  nano-ops bench <url> [-n 100] [-c 10]       Concurrent HTTP load & p99 benchmark (nano-bench)
  nano-ops audit [path] [--json]       Supply-chain & package.json audit (nano-audit)
  nano-ops audit [path] [--json]       Supply-chain & package.json audit (nano-audit)
  nano-ops chaos <target> [--port 4101] [--latency 100] [--error-rate 0.1]
  nano-ops pulse [--port 4100]                Start shielded live telemetry server (nano-pulse-monitor)
  nano-ops doctor [--repo .] [--url <url>]    All-in-one code + HTTP + latency health diagnostic
`);
}

try {
  if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
    printHelp();
    process.exit(0);
  }

  if (cmd === 'scan') {
    const target = rest.find((a) => !a.startsWith('--')) || '.';
    const report = await scanPath(target);
    if (jsonOutput) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`\n🛡️  [nano-ops scan] Scanned ${report.scannedFiles} file(s) — ${report.totalFindings} finding(s)`);
      for (const f of report.findings) {
        console.log(`   [${f.severity}] ${f.ruleId} at ${f.file}:${f.line} — ${f.title}`);
      }
    }
    process.exit(report.totalFindings > 0 ? 1 : 0);
  }

  if (cmd === 'recon') {
    const raw = rest.find((a) => !a.startsWith('--')) || 'http://localhost:4100';
    const url = raw.startsWith('http://') || raw.startsWith('https://') ? new URL(raw) : new URL(`http://${raw}`);
    const host = url.hostname;
    const isHttps = url.protocol === 'https:';
    const port = url.port ? Number(url.port) : (isHttps ? 443 : null);
    const ports = port && !COMMON_PORTS.includes(port) ? [...COMMON_PORTS, port] : COMMON_PORTS;

    const [dnsReport, portResults] = await Promise.all([inspectDns(host), scanPorts(host, ports)]);
    const openPorts = portResults.filter((p) => p.open);
    const tlsReport = isHttps ? await inspectTls(host, port || 443).catch((e) => ({ error: e.message })) : null;
    const base = port ? `${url.protocol}//${host}:${port}` : `${url.protocol}//${host}`;
    const httpReport = port || openPorts.some((p) => p.port === 80 || p.port === 443) ? await auditHttpHeaders(base) : null;
    const endpoints = httpReport ? await probeEndpoints(base) : null;

    if (jsonOutput) {
      console.log(JSON.stringify({ host, dnsReport, openPorts, tlsReport, httpReport, endpoints }, null, 2));
    } else {
      console.log(`\n🔎 [nano-ops recon] ${host} — Open ports: ${openPorts.map((p) => p.port).join(', ') || 'none'}`);
      if (tlsReport && !tlsReport.error) {
        console.log(`   TLS: ${tlsReport.protocol} · ${tlsReport.daysRemaining} days left (${tlsReport.subject})`);
      }
      if (httpReport) {
        console.log(`   HTTP Grade: ${httpReport.grade} (${httpReport.score}/100)`);
      }
    }
    process.exit(0);
  }

  if (cmd === 'bench') {
    const url = rest.find((a) => a.startsWith('http://') || a.startsWith('https://')) || 'http://localhost:4100/health';
    const requests = Number(getFlag(['-n', '--requests'], 100));
    const concurrency = Number(getFlag(['-c', '--concurrency'], 10));
    const report = await runBenchmark(url, { requests, concurrency });
    if (jsonOutput) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      const l = report.latencyMs;
      console.log(`\n⚡ [nano-ops bench] ${report.totalRequests} reqs @ ${report.reqPerSec} req/s`);
      console.log(`   Latency (ms): p50=${l.p50}  p95=${l.p95}  p99=${l.p99}  max=${l.max}`);
      console.log(`   Statuses    : ${Object.entries(report.statusCounts).map(([k, v]) => `${k}=${v}`).join(' · ')}`);
    }
    process.exit(0);
  }

  if (cmd === 'pulse') {
    const port = Number(getFlag(['--port', '-p'], 4100));
    const { createApp } = require('nano-pulse-monitor/src/app.js');
    createApp().listen(port, () => console.log(`📈 [nano-ops pulse] Shielded telemetry running on http://localhost:${port}`));
    return;
  }

  if (cmd === 'audit') {
    const target = rest.find((a) => !a.startsWith('-')) || '.';
    const report = await auditPackage(target);
    if (jsonOutput) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`\n[nano-ops audit] ${report.name}: ${report.passed ? 'PASS' : 'FAIL'} (Score: ${report.score}/100)`);
      for (const f of report.findings) {
        console.log(`  - [${f.severity.toUpperCase()}] ${f.rule}: ${f.message}`);
      }
      console.log('');
    }
    process.exit(report.passed ? 0 : 1);
  }

  if (cmd === 'audit') {
    const target = rest.find((a) => !a.startsWith('-')) || '.';
    const report = await auditPackage(target);
    if (jsonOutput) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`\n[nano-ops audit] ${report.name}: ${report.passed ? 'PASS' : 'FAIL'} (Score: ${report.score}/100)`);
      for (const f of report.findings) {
        console.log(`  - [${f.severity.toUpperCase()}] ${f.rule}: ${f.message}`);
      }
      console.log('');
    }
    process.exit(report.passed ? 0 : 1);
  }

  if (cmd === 'chaos') {
    const target = rest.find((a) => !a.startsWith('-')) || 'http://localhost:4100';
    const portIdx = rest.indexOf('--port');
    const latIdx = rest.indexOf('--latency');
    const errIdx = rest.indexOf('--error-rate');
    const dropIdx = rest.indexOf('--drop-rate');
    const port = portIdx !== -1 ? Number(rest[portIdx + 1]) : 4101;
    const latencyMs = latIdx !== -1 ? Number(rest[latIdx + 1]) : 100;
    const errorRate = errIdx !== -1 ? Number(rest[errIdx + 1]) : 0.1;
    const dropRate = dropIdx !== -1 ? Number(rest[dropIdx + 1]) : 0;

    const proxy = createChaosProxy({ target, latencyMs, jitterMs: Math.floor(latencyMs * 0.5), errorRate, dropRate });
    proxy.listen(port, () => {
      console.log(`[nano-ops chaos] Proxy listening on http://localhost:${port} -> ${target} (latency=${latencyMs}ms, errorRate=${errorRate}, dropRate=${dropRate})`);
    });
    return;
  }

  if (cmd === 'doctor') {
    const repoPath = getFlag(['--repo'], '.');
    const targetUrl = getFlag(['--url'], rest.find((a) => a.startsWith('http://') || a.startsWith('https://')) || null);
    const report = await runDoctor({ repoPath, targetUrl });
    if (jsonOutput) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`\n🩺 [nano-ops doctor] Overall Status: ${report.passed ? 'PASS ✅' : 'NEEDS ATTENTION ⚠️'}`);
      console.log(`   Code Audit : ${report.codeAudit.scannedFiles} files scanned, ${report.codeAudit.totalFindings} finding(s)`);
      if (report.httpAudit) {
        console.log(`   HTTP Grade : ${report.httpAudit.grade} (${report.httpAudit.score}/100)`);
      }
      if (report.benchmark) {
        console.log(`   Latency    : p50=${report.benchmark.latencyMs.p50}ms · p99=${report.benchmark.latencyMs.p99}ms (${report.benchmark.reqPerSec} req/s)`);
      }
      console.log('');
    }
    process.exit(report.passed ? 0 : 1);
  }

  console.error(`Unknown subcommand: ${cmd}`);
  printHelp();
  process.exit(1);
} catch (err) {
  console.error(`nano-ops error: ${err.message}`);
  process.exit(1);
}

}
main();
