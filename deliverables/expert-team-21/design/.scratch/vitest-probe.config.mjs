// QA scratch: minimal vitest config for import-chain probe (outside src, not project config)
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['E:/workspace/商城/knowledge-base/deliverables/expert-team-21/design/.scratch/probe-*.test.mts'],
    exclude: []
  }
});