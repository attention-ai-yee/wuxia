"""Create a REVIEW COPY of the Godot data resource from the frozen 1.1 snapshot."""
import json, pathlib
root=pathlib.Path(__file__).resolve().parents[2]
b=json.loads((root/'docs/migration/v1.1-baseline.json').read_text('utf8'))
out=root/'dist/work/catalog.tres'
out.parent.mkdir(parents=True,exist_ok=True)
with out.open('w',encoding='utf8') as f:
    f.write('[gd_resource type="Resource" script_class="JYCatalog" load_steps=2 format=3]\n\n[ext_resource type="Script" path="res://data/catalog.gd" id="1"]\n\n[resource]\nscript = ExtResource("1")\n')
    for k in ['places','skills','npcs','quests','objects','camps','houses','roads_xz']:
        values=b[k]
        for item in values:
            if isinstance(item,dict) and 'suggested_id' in item:
                item['uid']=item.pop('suggested_id')
                if 'x' in item:item['at']=[item['x'],item['z']]
        f.write(k+' = [\n'+',\n'.join(json.dumps(e,ensure_ascii=False) for e in values)+'\n]\n')
print(out)
