# nano-ops-cli

Unified zero-dependency Node.js DevSecOps CLI combining static vulnerability auditing (`nano-shield`), network/TLS/DNS/HTTP reconnaissance (`nano-recon`), concurrent HTTP load benchmarking (`nano-bench`), and shielded live system telemetry (`nano-pulse-monitor`).

## Commands

~~~bash
node ./bin/cli.js scan ./src
node ./bin/cli.js recon https://github.com
node ./bin/cli.js bench http://localhost:4100/health -n 100 -c 10
node ./bin/cli.js pulse --port 4100
node ./bin/cli.js doctor --repo . --url http://localhost:4100/health
~~~

## Test

~~~bash
npm test
~~~
