import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const script = fileURLToPath(new URL('./hashfilenames.mjs', import.meta.url));

function fixture(t, files) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-hash-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    const filename = path.join(directory, name);
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, content);
  }
  return directory;
}

function hashed(name, content) {
  const extension = path.extname(name);
  const digest = createHash('sha256').update(content).digest('hex').slice(0, 16);
  return `${name.slice(0, -extension.length)}.${digest}${extension}`;
}

function run(directory) {
  execFileSync(process.execPath, [script, directory]);
}

test('md直下の「問題番号.md」から解説のある問題番号だけをindex.htmlに書き込む', (t) => {
  const directory = fixture(t, {
    'md/104.md': '解説1',
    'md/1011.md': '解説2',
    'md/README.md': '説明',
    'md/42a.md': '別の資料',
    'md/13.txt': 'メモ',
    'md/backup/25.md': '旧版',
    'index.html': '<div id="contents" data-editorials=""></div>',
    'sub/index.html': '<div data-editorials=""></div>',
  });
  run(directory);
  const html = fs.readFileSync(path.join(directory, 'index.html'), 'utf8');
  const ids = html.match(/data-editorials="([^"]*)"/)[1].split(',');
  assert.deepEqual(ids.sort(), ['1011', '104']);
  assert.equal(fs.readFileSync(path.join(directory, 'sub/index.html'), 'utf8'), '<div data-editorials=""></div>');
  assert.equal(fs.readFileSync(path.join(directory, 'md/104.md'), 'utf8'), '解説1');
});

test('解説がないときもlibの参照を更新し、外部のAceローダーのURLは維持する', (t) => {
  const pager = 'window.pager = {};';
  const html = (name) =>
    '<div id="contents" data-editorials=""></div>' +
    '<script src="https://tatt61880.github.io/kuin-web/src/ace-loader.js"></script>' +
    `<script src="./${name}?v=1#pager"></script>`;
  const directory = fixture(t, {
    'md/README.md': '説明',
    'lib/table-pager.js': pager,
    'index.html': html('lib/table-pager.js'),
  });
  run(directory);
  const name = hashed('lib/table-pager.js', pager);
  assert.equal(fs.readFileSync(path.join(directory, name), 'utf8'), pager);
  assert.equal(fs.existsSync(path.join(directory, 'lib/table-pager.js')), false);
  assert.equal(fs.readFileSync(path.join(directory, 'index.html'), 'utf8'), html(name));
});
