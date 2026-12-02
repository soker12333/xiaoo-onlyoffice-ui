import re, sys, hashlib
src=open(sys.argv[1],encoding='utf8').read()
out=re.sub(r'/\*[\s\S]*?\*/','',src)
prev=None
while prev!=out:
    prev=out; out=re.sub(r'\n[ \t]*\n','\n',out)
print(hashlib.sha256(out.encode()).hexdigest(), len(out.encode()))
if len(sys.argv)>2: open(sys.argv[2],'w',encoding='utf8').write(out)
