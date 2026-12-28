# Builds record.html (the narration recording page) from record-src.html + record_lines.json
import json
src=open('/home/claude/a-muslim-al-saghir/voice/record-src.html').read()
data=json.load(open('/home/claude/a-muslim-al-saghir/voice/record_lines.json'))
al=json.load(open('/home/claude/a-muslim-al-saghir/voice/key_aliases.json'))
open('/home/claude/a-muslim-al-saghir/record.html','w').write(src.replace('/*DATA*/[]',json.dumps(data,ensure_ascii=False)).replace('/*ALIAS*/{}',json.dumps(al)))
print('ok')
