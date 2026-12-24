import asyncio,json,os,re
from playwright.async_api import async_playwright
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page();await pg.goto('file:///home/claude/a-muslim-al-saghir/index.html');await pg.wait_for_timeout(600)
        r=await pg.evaluate("""()=>{const out={};const add=t=>{const n=normT(t);if(n)out[audioKey(t)]=n};
         LESSONS.forEach(l=>(l.steps||[]).forEach(s=>{
          if(s.t==='scene')add(s.say||stripTags(s.text));else add(stripTags(s.text||''));
          if(s.t==='tap'){s.items.forEach(it=>{add(tapSay(it));if(s.ordered)add('لأ، الأول '+it.n)});add(stripTags(s.done||'صح! ربنا خلق كل الحاجات دي 🎉'))}
          if(s.t==='choose'){add(s.good);add(s.bad)}}));return out}""")
        await b.close();return r
L=asyncio.run(m())
pr=json.load(open('/home/claude/a-muslim-al-saghir/voice/pron.json'))
def prep(t):
    t=t.replace('ﷺ','صلى الله عليه وسلم');t=re.sub(r'\s*…\s*','… ',t)
    for a,b in pr.items(): t=t.replace(a,b)
    return ('[excited] ' if t.startswith('صح') else '[warm] ')+t
P={k:prep(v) for k,v in L.items()}
json.dump(P,open('tts.json','w'),ensure_ascii=False,indent=0)
A='/home/claude/a-muslim-al-saghir/audio'
for f in os.listdir(A):
    if f.endswith('.mp3') and f[:-4] not in P: os.remove(f'{A}/{f}');print('removed',f)
print('missing',[P[k] for k in P if not os.path.exists(f'{A}/{k}.mp3')])
