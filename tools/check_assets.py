"""Inventory Blender sources and actual GLBs, including skin, clip and image checks."""
import hashlib
import json
import struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def sha(p):
    with p.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()
def inspect(name,cfg):
    src=ROOT/'art/blender'/cfg['source']
    assert src.is_file() and src.stat().st_size>1000,src
    file=ROOT/'game/assets'/cfg['asset']
    raw=file.read_bytes()
    magic,version,size,length,kind=struct.unpack_from('<4sIIII',raw)
    assert magic==b'glTF' and version==2 and size==len(raw) and kind==0x4e4f534a
    doc=json.loads(raw[20:20+length])
    nodes={o.get('name') for o in doc['nodes']}
    assert set(cfg.get('required',[]))<=nodes,(name,nodes)
    anim=[o['name'] for o in doc.get('animations',[])]
    if cfg.get('portable_ramps'):
        for mat in doc['materials']:
            rgb=mat['pbrMetallicRoughness'].get('baseColorFactor',[1.,1.,1.,1.])
            assert min(rgb[:3])<.96,(name,mat['name'],'missing portable colour')
    if cfg.get('rig'):
        assert {'Blink','Wince','Resolve','GlanceL','GlanceR'} <= {t for m in doc['meshes'] for t in m.get('extras',{}).get('targetNames',[])}
        assert {'Ready','WindHeavy','WindSpin','Broken','Pursuit','Finisher'}<=set(anim)
        assert len(doc['skins'][0]['joints'])>=37
        assert 'Jog' in anim
        assert {p+s for p in ('Guard','Step') for s in ('Left','Right','Forward','Back')}<=set(anim)
        assert {'Run','Idle','Light1','Heavy','Glide','DoubleJump','Parry','Fish'}<=set(anim)
        assert all('skin' in o for o in doc['nodes'] if 'mesh' in o)
    tris=sum(doc['accessors'][p['indices']]['count']//3 for o in doc['meshes'] for p in o['primitives'])
    assert tris>0
    images=[]
    body=length+28
    for im in doc.get('images',[]):
        v=doc['bufferViews'][im['bufferView']]
        begin=body+v.get('byteOffset',0)
        img=raw[begin:begin+v['byteLength']]
        assert len(img)==v['byteLength'] and img[:2] in [b'\x89P',b'\xff\xd8',b'RI']
        images.append(dict(name=im.get('name',''),bytes=len(img)))
    print(name, 'mesh triangles',tris,'actions',len(anim),'embedded maps',len(images))
    return dict(name=name,source=cfg['source'],glb=cfg['asset'],source_sha256=sha(src),glb_sha256=sha(file),triangles=tris,materials=len(doc.get('materials',[])),objects=len(nodes),bones=len(doc.get('skins',[{'joints':[]}])[0]['joints']),images=images,clips=anim)
if __name__=='__main__':
    manifest=json.loads((ROOT/'art/manifest.json').read_text(encoding='utf8'))
    audit=[inspect(k,v) for k,v in manifest.items()]
    assert set((ROOT/'game/assets').rglob('*.glb'))=={ROOT/'game/assets'/v['asset'] for v in manifest.values()}
    path=ROOT/'docs/evidence/assets.json'
    path.parent.mkdir(exist_ok=True,parents=True)
    path.write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf8')
