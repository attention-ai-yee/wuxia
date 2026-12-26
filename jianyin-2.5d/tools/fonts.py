"""把两款 OFL 字体裁成常用字 woff2。用法：python tools/fonts.py（需要 fonttools brotli）"""
import os, glob, subprocess, sys, tempfile
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
chars = {chr(c) for c in range(32, 127)} | set('·—…“”‘’、。，！？：；（）《》【】「」×＋－％〇→←↑↓✕★☆●○◆◇')
for a in range(0xB0, 0xD8):
    for b in range(0xA1, 0xFF):
        try: chars.add(bytes([a, b]).decode('gb2312'))
        except UnicodeDecodeError: pass
for f in glob.glob(H + '/src/**/*.js', recursive=True) + [H + '/index.html']: chars |= set(open(f, encoding='utf8').read())
chars = {c for c in chars if c >= ' '}
t = os.path.join(tempfile.gettempdir(), 'jianyin-chars.txt'); open(t, 'w', encoding='utf8').write(''.join(sorted(chars)))
for n in ['brush', 'noto']:
    subprocess.check_call([sys.executable, '-m', 'fontTools.subset', f'{H}/../jianghu/fonts/{n}.ttf', f'--text-file={t}', '--flavor=woff2', f'--output-file={H}/assets/font/{n}.woff2'])
# 字库清单供 npm test 核对，正文出现清单外的字就会提示重跑本脚本
open(f'{H}/tools/glyphs.txt', 'w', encoding='utf8', newline='\n').write(''.join(sorted(chars)) + '\n')
