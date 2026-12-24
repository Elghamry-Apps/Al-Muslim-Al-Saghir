import os,json,urllib.request,concurrent.futures,time
for l in open('.env'):
    k,v=l.strip().split('=',1);os.environ[k]=v
K=os.environ['ELEVENLABS_API_KEY'];V='I3u6waC588j43py1kDN2'
P=json.load(open('tts.json'));OUT='/home/claude/a-muslim-al-saghir/audio'
def one(item):
    k,t=item;f=f'{OUT}/{k}.mp3'
    if os.path.exists(f) and os.path.getsize(f)>1000: return k,'skip'
    for a in range(3):
        try:
            req=urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{V}?output_format=mp3_44100_64',
              data=json.dumps({'text':t,'model_id':'eleven_v4','language_code':'ar'}).encode(),headers={'xi-api-key':K,'Content-Type':'application/json'})
            r=urllib.request.urlopen(req,timeout=120).read();open(f,'wb').write(r);return k,'ok'
        except urllib.error.HTTPError as e:
            body=e.read()[:200]
            if e.code in (401,402,403): return k,f'ERR {e.code} {body}'
            time.sleep(5)
        except Exception as e: time.sleep(5)
    return k,'FAIL'
with concurrent.futures.ThreadPoolExecutor(3) as ex:
    for i,(k,st) in enumerate(ex.map(one,P.items())):
        print(i,k,st,flush=True)
        if st.startswith('ERR'): print('STOP',flush=True); os._exit(1)
print('DONE',flush=True)
