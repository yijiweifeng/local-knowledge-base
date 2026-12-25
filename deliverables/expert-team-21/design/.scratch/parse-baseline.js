// QA scratch: parse vitest JSON report -> per-file test counts (baseline probe)
const fs = require('fs');
const r = JSON.parse(fs.readFileSync('E:/workspace/商城/knowledge-base/deliverables/expert-team-21/design/.scratch/baseline-probe.json', 'utf8'));
console.log('suites:', r.numTotalTestSuites, '| total tests:', r.numTotalTests, '| passed:', r.numPassedTests, '| failed:', r.numFailedTests, '| pending:', r.numPendingTests);
const byFile = {};
for (const t of r.testResults) {
  const f = t.name.split('src').slice(1).join('src').replace(/\\/g, '/');
  byFile[f] = (t.assertionResults || []).length;
}
const keys = Object.keys(byFile).sort();
for (const k of keys) console.log(byFile[k], k);