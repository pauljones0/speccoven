import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const output = '.speccoven/out/site';
rmSync(output, { recursive: true, force: true });
mkdirSync(join(output, 'core'), { recursive: true });
for (const name of ['index.html', 'styles.css', 'app.js', 'fixtures']) {
  cpSync(join('web', name), join(output, name), { recursive: true });
}
for (const name of ['evidence.js', 'verify.js']) {
  cpSync(join('dist/core', name), join(output, 'core', name));
}
console.log(`Browser Receipt Verifier built at ${output}`);
