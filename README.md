# nano-ops-cli

[![CI](https://github.com/gologerke-lgtm/nano-ops-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/gologerke-lgtm/nano-ops-cli/actions/workflows/ci.yml)

**Unified Zero-Dependency DevSecOps CLI** orchestrating static security scanning, network reconnaissance, HTTP load benchmarking, and live shielded telemetry in pure Node.js.

## Ecosystem Architecture

`nano-ops-cli` integrates six focused, zero-dependency modules into one command-line interface:

* **[nano-shield](https://github.com/gologerke-lgtm/nano-shield)** — Static security vulnerability and secret scanner
* **[nano-recon](https://github.com/gologerke-lgtm/nano-recon)** — Port scanner, endpoint prober, and HTTP security header grader
* **[nano-bench](https://github.com/gologerke-lgtm/nano-bench)** — Concurrent HTTP load generator and latency percentile (`p50`/`p95`/`p99`) analyzer
* **[nano-audit](https://github.com/gologerke-lgtm/nano-audit)** — Supply-chain, `package.json`, and lockfile security auditor
* **[nano-chaos](https://github.com/gologerke-lgtm/nano-chaos)** — HTTP fault-injection and resilience testing proxy
* **[nano-pulse-monitor](https://github.com/gologerke-lgtm/nano-pulse-monitor)** — Real-time shielded telemetry dashboard

## Installation

~~~bash
git clone https://github.com/gologerke-lgtm/nano-ops-cli.git
cd nano-ops-cli
npm link
~~~

## CLI Usage

~~~bash
nano-ops <command> [options]
~~~

| Command | Description | Example |
| :--- | :--- | :--- |
| `nano-ops scan [path] [--json]` | Run static security vulnerability scan | `nano-ops scan .` |
| `nano-ops recon <url\|host> [--json]` | Audit open ports, endpoints, and HTTP headers | `nano-ops recon http://localhost:4100` |
| `nano-ops bench <url> [-n 100] [-c 10]` | Run concurrent HTTP load & latency benchmark | `nano-ops bench http://localhost:4100/health -n 200 -c 20` |
| `nano-ops audit [path] [--json]` | Audit supply-chain, `package.json`, and lockfile hygiene | `nano-ops audit .` |
| `nano-ops chaos <url> [--port 4101]` | Start fault-injection proxy for latency & error testing | `nano-ops chaos http://localhost:4100 --latency 80 --error-rate 0.2` |
| `nano-ops pulse [--port 4100]` | Start shielded live telemetry server | `nano-ops pulse --port 4100` |
| `nano-ops doctor [--repo .] [--url <url>]` | All-in-one code, HTTP header, and latency diagnostic | `nano-ops doctor --repo . --url http://localhost:4100/health` |

## Programmatic API

~~~js
import { runDoctor } from 'nano-ops-cli';

const report = await runDoctor({
  repoPath: '.',
  targetUrl: 'http://localhost:4100/health',
  benchRequests: 100,
  benchConcurrency: 10
});

console.log(report.passed, report.codeAudit, report.packageAudit, report.httpAudit, report.benchmark);
~~~

## Testing

~~~bash
npm test
~~~

## License

MIT
