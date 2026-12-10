import { expect, test } from 'bun:test'
import path from 'node:path'

// Same extension as this file, so the emitted dist copy runs the emitted fixture.
const fixture = path.join(import.meta.dir, 'fixtures', `tier-skipped.fixture${path.extname(import.meta.path)}`)

/** Run the fixture, whose only scenario the critical tier skips, under `env` plus a clean reporter env. */
async function runAllSkipped(env: Record<string, string>): Promise<{ exitCode: number, output: string }> {
	const inherited = Object.entries(process.env).filter(([key]) => !key.startsWith('OPICE_') && key !== 'CI' && key !== 'GITHUB_ACTIONS')
	const proc = Bun.spawn(['bun', 'test', fixture], {
		cwd: import.meta.dir,
		env: { ...Object.fromEntries(inherited), OPICE_TIER: 'critical', ...env },
		stdout: 'pipe',
		stderr: 'pipe',
	})
	const [stdout, stderr] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()])
	return { exitCode: await proc.exited, output: stdout + stderr }
}

test('a strict CI run without credentials fails even when every scenario is tier-skipped', async () => {
	const { exitCode, output } = await runAllSkipped({ CI: 'true', OPICE_REPORT_STRICT: '1' })
	expect(exitCode, output).toBe(1)
	expect(output).toContain('strict reporting is on')
}, 30_000)

test('a strict run with an unusable DSN fails even when every scenario is tier-skipped', async () => {
	const { exitCode, output } = await runAllSkipped({ OPICE_DSN: 'https://id:secret@example.com/proj', OPICE_REPORT: 'always', OPICE_REPORT_STRICT: '1' })
	expect(exitCode, output).toBe(1)
	expect(output).toContain('strict reporting is on')
}, 30_000)

test('a strict run fails when the platform is unreachable and every scenario is tier-skipped', async () => {
	// Nothing listens on port 9: each attempt is refused at once, so only the retry backoff (~4.3s) passes.
	const { exitCode, output } = await runAllSkipped({ OPICE_ENDPOINT: 'http://127.0.0.1:9', OPICE_PROJECT: 'proj', OPICE_KEY: 'px_test', OPICE_REPORT: 'always', OPICE_REPORT_STRICT: '1' })
	expect(exitCode, output).toBe(1)
	expect(output).toContain('strict reporting is on')
}, 30_000)

test('a local strict run without credentials passes when every scenario is tier-skipped', async () => {
	const { exitCode, output } = await runAllSkipped({ OPICE_REPORT_STRICT: '1' })
	expect(exitCode, output).toBe(0)
	expect(output).toContain('1 pass')
}, 30_000)

test('a CI run without strict reporting still passes when every scenario is tier-skipped', async () => {
	const { exitCode, output } = await runAllSkipped({ CI: 'true' })
	expect(exitCode, output).toBe(0)
	expect(output).toContain('1 pass')
}, 30_000)
