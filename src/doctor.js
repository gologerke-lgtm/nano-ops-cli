import { auditPackage } from 'nano-audit';
import path from 'node:path';
import { scanPath } from 'nano-shield';
import { auditHttpHeaders, probeEndpoints } from 'nano-recon';
import { runBenchmark } from 'nano-bench';

/**
 * Runs an end-to-end DevSecOps diagnostic combining static code scan,
 * live HTTP header/endpoint recon, and a burst latency benchmark.
 */
export async function runDoctor({
  repoPath = '.',
  targetUrl = null,
  benchRequests = 30,
  benchConcurrency = 5
} = {}) {
  const resolvedRepo = path.resolve(process.cwd(), repoPath);
  const codeAudit = await scanPath(resolvedRepo);
  const packageAudit = await auditPackage(resolvedRepo);
  const packageAudit = await auditPackage(resolvedRepo);

  let httpAudit = null;
  let endpoints = null;
  let benchmark = null;

  if (targetUrl) {
    httpAudit = await auditHttpHeaders(targetUrl);
    endpoints = await probeEndpoints(targetUrl);
    benchmark = await runBenchmark(targetUrl, {
      requests: benchRequests,
      concurrency: benchConcurrency
    });
  }

  const sensitiveLeaks = (endpoints || []).filter((e) => e.sensitiveLeak).length;
  const passed =
    codeAudit.totalFindings === 0 &&
    packageAudit.passed &&
    
    packageAudit.passed &&
    
    sensitiveLeaks === 0 &&
    (!httpAudit || httpAudit.score >= 70);

  return {
    passed,
    repoPath: resolvedRepo,
    codeAudit,
    packageAudit,
    packageAudit,
    httpAudit,
    endpoints,
    benchmark
  };
}
