// Run by scenario-skip.test.ts in its own `bun test` process; not a test itself
// (the name keeps bun's discovery away from it). Run with OPICE_TIER=critical,
// its only scenario is tier-skipped and never opens a browser.
import { browserTest, step } from '../index.js'

browserTest({ name: 'extended only', url: 'data:text/html,<p>skipped</p>', tier: 'extended' }, async () => {
	await step('never runs', () => {})
})
