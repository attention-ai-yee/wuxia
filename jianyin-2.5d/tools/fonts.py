"""把两款 OFL 字体裁成常用字 woff2。用法：python tools/fonts.py（需要 fonttools brotli）"""
import os, glob, subprocess, sys
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
chars = {chr(c) for c in range(32, 127)} | set('·—…“”‘’、。，！？：；（）《》【】「」×＋－％〇→←↑↓✕★☆●○◆◇')
for a in range(0xB0, 0xD8):
    for b in range(0xA1, 0xFF):
        try: chars.add(bytes([a, b]).decode('gb2312'))
        except UnicodeDecodeError: pass
for f in glob.glob(H + '/src/**/*.js', recursive=True) + [H + '/index.html']: chars |= set(open(f, encoding='utf8').read())
t = '/tmp/chars.txt'; open(t, 'w', encoding='utf8').write(''.join(sorted(chars)))
for n in ['brush', 'noto']:
    subprocess.check_call([sys.executable, '-m', 'fontTools.subset', f'{H}/../jianghu/fonts/{n}.ttf', f'--text-file={t}', '--flavor=woff2', f'--output-file={H}/assets/font/{n}.woff2'])
