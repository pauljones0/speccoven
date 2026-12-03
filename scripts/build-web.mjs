import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compareText } from '../dist/core/evidence.js';
import { verifyEvidence } from '../dist/core/verify.js';

const output = '.speccoven/out/site';
const evidenceRoot = '.kiro/specs/speccoven-core/evidence';
const tasksFile = '.kiro/specs/speccoven-core/tasks.md';

function parseTaskTitles(markdown) {
  const titles = new Map();
  for (const match of markdown.matchAll(/^- \[[ xX-]\] [0-9]+(?:\.[0-9]+)*\. (T-[0-9]{2,}) (.+)$/gm)) {
    titles.set(match[1], match[2].trim());
  }
  return titles;
}

rmSync(output, { recursive: true, force: true });
mkdirSync(join(output, 'core'), { recursive: true });
mkdirSync(join(output, 'dogfood'), { recursive: true });

for (const name of ['index.html', 'styles.css', 'app.js', 'lab.js', 'pbt.js', 'ui-helpers.js', 'fixtures']) {
  cpSync(join('web', name), join(output, name), { recursive: true });
}
for (const name of ['evidence.js', 'verify.js', 'seal.js']) {
  cpSync(join('dist/core', name), join(output, 'core', name));
}
if (existsSync('docs/images/devpost-cover-1200x800.png')) {
  cpSync('docs/images/devpost-cover-1200x800.png', join(output, 'og-cover.png'));
}

const taskTitles = existsSync(tasksFile) ? parseTaskTitles(readFileSync(tasksFile, 'utf8')) : new Map();
const dogfoodEntries = [];

if (existsSync(evidenceRoot)) {
  const phases = readdirSync(evidenceRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort(compareText);

  for (const phase of phases) {
    const phasePath = join(evidenceRoot, phase);
    const tasks = readdirSync(phasePath, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort(compareText);

    for (const taskId of tasks) {
      const sourceDir = join(phasePath, taskId);
      const bundleSrc = join(sourceDir, 'evidence-bundle.json');
      const manifestSrc = join(sourceDir, 'current-state-manifest.json');
      if (!existsSync(bundleSrc) || !existsSync(manifestSrc)) continue;

      const targetDir = join(output, 'dogfood', phase, taskId);
      mkdirSync(targetDir, { recursive: true });
      const bundleDest = join(targetDir, 'evidence-bundle.json');
      const manifestDest = join(targetDir, 'current-state-manifest.json');
      cpSync(bundleSrc, bundleDest);
      cpSync(manifestSrc, manifestDest);
      chmodSync(bundleDest, 0o644);
      chmodSync(manifestDest, 0o644);

      const bundle = JSON.parse(readFileSync(bundleSrc, 'utf8'));
      const manifest = JSON.parse(readFileSync(manifestSrc, 'utf8'));
      const result = verifyEvidence(bundle, manifest);

      dogfoodEntries.push({
        id: `${phase}/${taskId}`,
        phase,
        task_id: taskId,
        title: taskTitles.get(taskId) ?? taskId,
        task_type: result.task_type,
        task_checked: result.task_checked,
        expected_verdict: result.verdict,
        commit_sha: manifest.commit_sha,
        bundle: `./dogfood/${phase}/${taskId}/evidence-bundle.json`,
        manifest: `./dogfood/${phase}/${taskId}/current-state-manifest.json`,
      });
    }
  }
}

writeFileSync(
  join(output, 'dogfood', 'index.json'),
  `${JSON.stringify({ entries: dogfoodEntries }, null, 2)}\n`,
);
console.log(`Browser Receipt Verifier built at ${output} (${dogfoodEntries.length} dogfood pairs indexed)`);
