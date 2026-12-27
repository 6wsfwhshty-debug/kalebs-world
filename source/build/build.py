# Makes the standalone Windows edition's files (bundle/) from the shared game (game/), then lists them with their hashes.
import os,shutil,json,hashlib,sys,re
W=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); VER=sys.argv[1]; RUNTIME=1; O=W+'/bundle/game'
NEWS=json.load(open(W+'/build/news.json'))
shutil.rmtree(O,ignore_errors=True); shutil.copytree(W+'/game',O); shutil.copy(W+'/build/app.js',O+'/js/app.js'); os.makedirs(O+'/fonts',exist_ok=True)
css=''
for w in (600,700,800):
    shutil.copy(f'{W}/build/fonts/overpass-latin-{w}-normal.woff2',f'{O}/fonts/overpass-{w}.woff2'); css+=f"@font-face{{font-family:Overpass;font-weight:{w};font-display:block;src:url(fonts/overpass-{w}.woff2) format('woff2')}}\n"
def edit(f,rs):
    s=open(O+'/'+f).read()
    for a,b in rs:
        assert s.count(a)==1,(f,s.count(a),a[:70]); s=s.replace(a,b)
    open(O+'/'+f,'w').write(s)
i=open(O+'/index.html').read(); i=re.sub(r'<meta name="claude:search"[^>]*>\n?','',i); i=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>\n?','',i); open(O+'/index.html','w').write(i)
edit('index.html',[("<title>Kaleb's World PC</title>","<title>Kaleb's World</title>"),('<style>\n','<style>\n'+css+'#upN{margin:0 0 8px}#mpA{height:44px;border:0;border-radius:9px;background:var(--soft);padding:3px 12px 0;width:100%}.byA{margin-top:16px}\n'),
 ('<script src="js/three.min.js">','<script src="js/app.js"></script><script src="js/three.min.js">'),
 ('<p>Updates arrive by themselves. Your worlds stay saved on this computer.</p>','<p>Your worlds stay saved on this computer.</p>'),
 ('<ul id="news">','<p id="upN"></p><div class="btns"><button class="act" id="upB">Check for updates</button></div><ul id="news">'),
 ('<button class="act" id="sFull">Full screen</button>','<button class="act" id="sFull">Full screen</button><button class="act" id="quitB">Quit the game</button>'),
 ('<button class="act pri" id="mpH">Host this world</button></div>','<button class="act pri" id="mpH">Host this world</button></div><p class="byA">Everyone needs to be on the same home network. Open games show up here by themselves. If one does not, type the address shown on that PC.</p><div class="set"><label for="mpA">Address</label><input id="mpA" maxlength="22" placeholder="192.168.1.20" autocomplete="off"></div><div class="btns"><button class="act" id="mpGo">Connect to that PC</button></div><p id="mpI" role="status"></p><p id="mpMe"></p>')])
edit('js/net.js',[('tokens = Math.min(12, tokens + dt * 17);','tokens = 80; /* home network: no message limit to respect */'),
 ("'Not connected. Sign in to Claude on this computer and open the game from the link.'","'The home network could not be opened. Restart the game and try again.'"),("'This account can look but not play together. Ask the owner to invite you.'","'That game could not be joined.'")])
s=open(O+'/js/pcplay.js').read(); short='.'.join(VER.split('.')[:2]) if VER.endswith('.0') else VER
s,n=re.subn(r"V = X\.V = '[^']*', NEWS = \[",lambda m:f"V = X.V = '{short}', NEWS = ["+''.join(json.dumps(t)+', ' for t in NEWS),s); assert n==1; open(O+'/js/pcplay.js','w').write(s)
B=W+'/bundle'; F=[]
for d,_,fs in os.walk(B):
    for f in sorted(fs):
        p=os.path.relpath(d+'/'+f,B).replace(os.sep,'/')
        if p=='bundle.json': continue
        b=open(B+'/'+p,'rb').read(); F.append(dict(p=p,s=len(b),h=hashlib.sha256(b).hexdigest()))
F.sort(key=lambda f:f['p']); json.dump(dict(version=VER,runtime=RUNTIME,notes=NEWS,files=F),open(B+'/bundle.json','w'),indent=1); print(VER,len(F),'files',sum(f['s'] for f in F)//1024,'KB')
