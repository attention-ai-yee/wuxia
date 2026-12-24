"""Provide stable regular-weight metrics to the runtime Slate glyph cache."""
from pathlib import Path
import shutil
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parents[2]
fonts = root / 'game/assets/fonts'
dest = root / 'unreal/Qingxi/Content/Type'
dest.mkdir(exist_ok=True, parents=True)
shutil.copyfile(fonts/'brush.ttf',dest/'brush.ttf')
font = TTFont(fonts/'noto.ttf')
if 'fvar' in font:
    instantiateVariableFont(font,{'wght':510},inplace=True)
    for key in [1,2,3,4,6,16,17]:
        font['name'].removeNames(nameID=key)
    for key,label in {1:'Qingxi UI',2:'Regular',3:'Qingxi UI 1.0',4:'Qingxi UI',6:'QingxiUI-Regular'}.items():
        font['name'].setName(label,key,3,1,0x409)
font.save(dest/'noto.ttf')
print('QINGXI TYPE READY', (dest/'noto.ttf').stat().st_size)
