// app 폴더의 모든 파일에 대해 SHA-256 을 계산해서 app/version.json 을 만들어요.
// 사용: node tools/make-manifest.js   (package.json 의 version 을 그대로 씀)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const appDir = path.join(root, 'app');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const shell = require(path.join(root, 'updater.js')).SHELL_VERSION;

function walk(dir, out = []) {
  for (const n of fs.readdirSync(dir)) {
    const p = path.join(dir, n);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (n !== 'version.json' && !n.startsWith('.')) out.push(p);
  }
  return out;
}

const files = {};
for (const p of walk(appDir).sort()) {
  files[path.relative(appDir, p).split(path.sep).join('/')] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}
const man = { version: pkg.version, shell, date: new Date().toISOString(), files };
fs.writeFileSync(path.join(appDir, 'version.json'), JSON.stringify(man, null, 2));
console.log('app/version.json 만듦: ' + pkg.version + ', 파일 ' + Object.keys(files).length + '개');
