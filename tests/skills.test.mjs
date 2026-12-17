import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

test('npm ships the reviewed Agent Skills and their supporting files unchanged', t => {
  const temp = mkdtempSync(join(tmpdir(), '77eggs-npm-'));
  t.after(() => rmSync(temp, { force: true, recursive: true }));
  const [pack] = JSON.parse(execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', temp], {
    cwd: root, encoding: 'utf8',
  }));
  const expected = [
    'skills/77eggs-plus-vantage-finops/SKILL.md',
    'skills/77eggs-plus-vantage-finops/workflow-guide.md',
    'skills/README.md',
    'skills/author-pricing-pack/SKILL.md',
    'skills/repo-to-economics/SKILL.md',
    'skills/repo-to-economics/claude-plugin.json',
    'skills/repo-to-economics/cursor-rule.mdc',
  ];
  assert.deepEqual(pack.files.map(file => file.path).filter(path => path.startsWith('skills/')).sort(), expected);
  for (const path of expected) {
    const archived = execFileSync('tar', ['-xOzf', join(temp, pack.filename), 'package/' + path]);
    assert.deepEqual(archived, readFileSync(join(root, path)), path);
  }
});
