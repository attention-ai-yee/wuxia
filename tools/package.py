"""Build an offline Windows x64 distribution and verify the resulting archive."""
from pathlib import Path
import hashlib
import os
import shutil
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
runtime = 'electron-v40.9.3-win32-x64.zip'
sha = '39b9ce0c7377ea4ec86e1447400e5974de661e3d745811bd6a0676420f5c51be'
out = ROOT / 'dist' / 'JianYin'
exe = out / '剑隐千山.exe'
if not exe.exists():
    sources = [ROOT / runtime]
    sources.extend((Path(os.environ['LOCALAPPDATA']) / 'electron' / 'Cache').glob('*/' + runtime))
    source = next((p for p in sources if p.is_file()), None)
    if not source:
        raise SystemExit('Supply the Electron release archive in the project root: ' + runtime)
    with source.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != sha:
            raise ValueError('Unexpected Electron archive digest')
    with zipfile.ZipFile(source) as z:
        z.extractall(out)
    (out / 'electron.exe').rename(exe)
if (out / 'version').read_text().strip() != '40.9.3':
    raise ValueError('Unexpected Electron version')

subprocess.run(['node', 'build.cjs'], check=True)
shutil.copyfile('玩法说明.txt', out / '玩法说明.txt')
dest = out.parent / '剑隐千山-Windows-x64.zip'
with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED, compresslevel=5) as z:
    for p in sorted(out.rglob('*')):
        if p.is_file() and p.name != 'default_app.asar':
            z.write(p, '剑隐千山/' + p.relative_to(out).as_posix())
with zipfile.ZipFile(dest) as z:
    assert z.testzip() is None
    assert '剑隐千山/剑隐千山.exe' in z.namelist()
    assert z.read('剑隐千山/resources/app/index.html') == Path('剑隐千山.html').read_bytes()
print('Verified', dest, dest.stat().st_size, 'bytes')
