# Puts the built version into the updates folder (the GitHub repository). PCs read latest.json, then versions/<number>/.
import sys,os,json,shutil
W=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R=sys.argv[1]; m=json.load(open(W+'/bundle/bundle.json')); to=f"{R}/versions/{m['version']}"; assert not os.path.exists(to),'that version is already out: use a new number'
for f in m['files']:
    q=to+'/'+f['p']; os.makedirs(os.path.dirname(q),exist_ok=True); shutil.copy(W+'/bundle/'+f['p'],q)
json.dump(m,open(R+'/latest.json','w'),indent=1); print('ready to push',m['version'])
