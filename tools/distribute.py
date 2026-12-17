"""Verify an offline archive and put a test copy outside the project tree."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist/godot'
EVIDENCE = ROOT / 'docs/evidence'
TITLE = '剑隐千山'
def sha(file):
    with file.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()

def archive(file_list, base, dest, prefix):
    pairs=[(path,prefix+'/'+('README.md' if path==ROOT/'Godot-工程入口.md' else path.relative_to(base).as_posix())) for path in file_list]
    with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
        for source,entry in pairs:z.write(source,entry)
    with zipfile.ZipFile(dest) as z:
        assert z.testzip() is None
        assert len(z.namelist())==len(set(z.namelist()))==len(pairs)
        for source,entry in pairs:
            assert hashlib.sha256(z.read(entry)).hexdigest()==sha(source),entry
    print(dest.name, len(pairs), 'files', dest.stat().st_size, sha(dest))

def pack_game(tag):
    base=DIST/(tag+'-win64')
    assert all((base/name).exists() for name in ('剑隐千山.exe','剑隐千山.pck','游戏指南.txt','licenses/Godot-LICENSE.txt','licenses/Godot-COPYRIGHT.txt','licenses/OFL-NotoSansSC.txt','licenses/OFL-MaShanZheng.txt','licenses/VSCO-LICENSE.txt','licenses/CREDITS.txt'))
    files=sorted(p for p in base.rglob('*') if p.is_file() and p.suffix.lower() in {'.exe','.pck','.dll','.txt'})
    assert not any(f.name.lower() in {'electron.exe','node.exe'} for f in files)
    dest=DIST/f'{TITLE}-Godot-{tag}-Windows-x64.zip'
    archive(files,base,dest,TITLE)
    release={'tag':tag,'archive':dest.name,'sha256':sha(dest),'files':{f.relative_to(base).as_posix():sha(f) for f in files}}
    EVIDENCE.mkdir(exist_ok=True,parents=True)
    profile='ink-' if tag.endswith('-ink') else ''
    (EVIDENCE/(profile+'release.json')).write_text(json.dumps(release,indent=2,ensure_ascii=False),encoding='utf8')
    test=Path(tempfile.mkdtemp(prefix='Jianyin Godot QA '))/'解压试玩'
    with zipfile.ZipFile(dest) as z:z.extractall(test)
    exe=test/TITLE/'剑隐千山.exe'
    assert sha(exe)==sha(base/exe.name)
    (ROOT/'dist/work'/(profile+'archive_path.txt')).write_text(str(exe),encoding='utf8')
    print('Extracted:',exe)

def pack_sources(tag):
    required=['game/project.godot','game/export_presets.cfg','tools/audio/songbook.py','art/audio/index.json','art/audio/VSCO-LICENSE.txt','art/manifest.json','docs/progress.md','docs/游戏指南.txt','docs/evidence/release.json']
    for name in required:assert (ROOT/name).exists(),name
    files=[]
    for folder in ['game','art','tools/blender','tools/migration','tools/audio','tools/ink','tests/visual','docs/evidence']:
        for p in sorted((ROOT/folder).rglob('*')):
            if not p.is_file() or set(p.parts)&{'.godot','node_modules','__pycache__','.git'}:continue
            if p.suffix in {'.tmp','.pyc','.blend1','.log','.env','.pfx'}:continue
            files.append(p)
    files += [ROOT/n for n in ['Godot-工程入口.md','.gitignore','tools/release.ps1','tools/distribute.py','tools/check_assets.py','tools/verify_windows.ps1','tools/verify_upgrade.ps1','tools/preview.ps1','tools/score.py','tools/weave.cjs','tools/garden.cjs','tools/threads.cjs','docs/progress.md','docs/游戏指南.txt','docs/Godot开发手册.md','docs/migration/v1.1-baseline.json']]
    manifest=json.loads((ROOT/'art/manifest.json').read_text(encoding='utf8'))
    for cfg in manifest.values():
        assert ROOT/'art/blender'/cfg['source'] in files
        assert ROOT/'game/assets'/cfg['asset'] in files
    dest=DIST/f'{TITLE}-Godot-{tag}-源码与Blender工程.zip'
    archive(files,ROOT,dest,'JianYin')
    all_files=[p for p in DIST.iterdir() if p.suffix.lower() in {'.zip','.mp4'}]
    (DIST/'SHA256SUMS.txt').write_text(''.join(sha(p)+'  '+p.name+'\n' for p in sorted(all_files)),encoding='utf8')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('target',choices=['build','sources'])
    parser.add_argument('--tag',default='2.2.0')
    args=parser.parse_args()
    DIST.mkdir(parents=True,exist_ok=True)
    (ROOT/'dist/work').mkdir(parents=True,exist_ok=True)
    (pack_game if args.target=='build' else pack_sources)(args.tag)
