# Lines for the recording page, grouped by lesson in app order: voice/record_lines.json
import asyncio,json
from playwright.async_api import async_playwright
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page();await pg.goto('http://localhost:8765/index.html');await pg.wait_for_timeout(900)
        r=await pg.evaluate("""()=>{const seen=new Set();const out=[];
         const ids=(typeof ORDER!=='undefined'?ORDER:LESSONS.map(l=>l.id));
         ids.forEach(id=>{const l=LESSONS.find(x=>x.id===id);if(!l)return;const lines=[];
          const add=t=>{const n=normT(t);if(!n)return;const k=audioKey(t);if(seen.has(k))return;seen.add(k);lines.push({k,t:t.replace(/<[^>]+>/g,'').replace(/\\s+/g,' ').trim()})};
          (l.steps||[]).forEach(s=>{
           if(s.t==='scene')add(s.say||stripTags(s.text));else add(stripTags(s.text||''));
           if(s.t==='tap'){s.items.forEach(it=>{add(tapSay(it));if(s.ordered)add('لأ، الأول '+it.n)});add(stripTags(s.done||'صح! ربنا خلق كل الحاجات دي 🎉'))}
           if(s.t==='choose'){add(s.good);add(s.bad)}});
          out.push({id,title:stripTags(l.title||id),lines})});
         const ex=[];const addx=t=>{const n=normT(t);if(!n)return;const k=audioKey(t);if(seen.has(k))return;seen.add(k);ex.push({k,t:t.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim()})};
         addx('يلا نراجع على اللي اتعلمناه 🔁 نجاوب على شوية أسئلة');addx('صح! 🌟 راجعنا وفاكرين كويس');
         ADHKAR.forEach(d=>addx(d.when+' '+d.dhikr));
         addx('يلا ننام 😴 نحط إيدنا اليمين تحت خدنا ونقول: اللهم باسمك أموت وأحيا');addx('تصبحوا على خير 🌙');
         out.push({id:'extras',title:'المراجعة والأذكار',lines:ex});return out}""")
        await b.close();return r
R=asyncio.run(m())
json.dump(R,open('/home/claude/a-muslim-al-saghir/voice/record_lines.json','w'),ensure_ascii=False)
print(len(R),sum(len(x['lines']) for x in R)); [print(x['id'],x['title'],len(x['lines'])) for x in R]
