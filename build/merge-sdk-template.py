import hashlib, json, sys
from pathlib import Path
vendor, ctx, live_sdk, live_tpl = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4])
H = lambda b: hashlib.sha256(b).hexdigest()

def once(text, anchor, label):
    n = text.count(anchor)
    if n != 1:
        raise SystemExit(f'{label}: 锚点出现 {n} 次，预期 1 次')
    return text.index(anchor) + len(anchor)

# R1：从原厂→现役差异抽出三处插入。
v = (vendor / 'sdkjs/word/sdk-all.js').read_bytes().decode('utf-8')
l = live_sdk.read_bytes().decode('utf-8')
A1 = '\t\tthis.NameToInterface = {};\n'
A2 = '\t\tthis.GetFontFile = function(name, lStyle)\n\t\t{\n'
A3 = '\t\tthis.GetFontFileWeb = function(name, lStyle)\n\t\t{\n'
p = once(l, A1, 'live A1'); q = l.index('\n\t\tthis.Init = function()\n', p)
INS1 = l[p:q]
INS23 = '\t\t\tname = this.ResolveFontName(name);\n'
if not INS1.startswith('\t\t// XiaoO font policy') or 'var fontNameAliases = {' not in INS1 or 'this.ResolveFontName = function(name)' not in INS1:
    raise SystemExit('现役别名块形状不符')
for anchor in (A2, A3):
    if l[once(l, anchor, 'live'):].startswith(INS23) is False:
        raise SystemExit('现役解析调用位置不符')
def apply(text, label):
    out = text
    for anchor, ins in ((A3, INS23), (A2, INS23), (A1, INS1)):
        pos = once(out, anchor, label)
        if out[pos:].startswith(ins):
            raise SystemExit(f'{label}: 已含别名补丁')
        out = out[:pos] + ins + out[pos:]
    return out
proof = apply(v, 'vendor').encode('utf-8')
if proof != l.encode('utf-8'):
    raise SystemExit('别名补丁对原厂重放后与现役 deploy-v4 不同，拒绝使用')
cand_path = ctx / 'sdkjs/word/sdk-all.js'
cand = cand_path.read_bytes()
merged = apply(cand.decode('utf-8'), 'candidate').encode('utf-8')
(ctx / 'xo-repack/sdk-all.js').write_bytes(merged)

# R2：模板。
vt = (vendor / 'web-apps/apps/documenteditor/main/app/template/Viewport.template').read_bytes()
lt = live_tpl.read_bytes()
ct_path = ctx / 'web-apps/apps/documenteditor/main/app/template/Viewport.template'
ct = ct_path.read_bytes()
import difflib
vl, ll, cl = vt.decode().splitlines(True), lt.decode().splitlines(True), ct.decode().splitlines(True)
ops = difflib.SequenceMatcher(None, vl, ll, autojunk=False).get_opcodes()
def replay(lines):
    out, pos = [], 0
    for tag, i1, i2, j1, j2 in ops:
        if tag == 'equal':
            continue
        # 每个改动块要求候选在同位置的原行与原厂一致，且上下文行一致。
        if lines[i1:i2] != vl[i1:i2]:
            raise SystemExit('候选模板在改动处与原厂不同，需人工合并')
        out += lines[pos:i1] + ll[j1:j2]; pos = i2
    out += lines[pos:]
    return ''.join(out).encode()
if replay(vl) != lt:
    raise SystemExit('模板补丁对原厂重放后与现役不同')
if len(cl) != len(vl):
    raise SystemExit('候选模板行数与原厂不同，需人工合并')
for tag, i1, i2, j1, j2 in ops:
    lo, hi = max(0, i1 - 2), min(len(vl), i2 + 2)
    if cl[lo:hi] != vl[lo:hi]:
        raise SystemExit('候选模板在改动块上下文处与原厂不同，需人工合并')
merged_tpl = replay(cl)
(ctx / 'xo-repack/Viewport.template').write_bytes(merged_tpl)
print(json.dumps({
  'sdk': {'vendorSha256': H(v.encode()), 'liveSha256': H(l.encode()), 'replayOnVendorSha256': H(proof),
          'replayOnVendorEqualsLive': True, 'candidateBeforeSha256': H(cand), 'candidateAfterSha256': H(merged),
          'insertions': [{'after': 'A1 this.NameToInterface', 'bytes': len(INS1.encode())},
                         {'after': 'A2 GetFontFile {', 'bytes': len(INS23)}, {'after': 'A3 GetFontFileWeb {', 'bytes': len(INS23)}],
          'aliasBlockSha256': H(INS1.encode())},
  'template': {'vendorSha256': H(vt), 'liveSha256': H(lt), 'candidateBeforeSha256': H(ct),
               'candidateEqualsVendor': ct == vt, 'hunks': sum(1 for o in ops if o[0] != 'equal'),
               'candidateAfterSha256': H(merged_tpl), 'afterEqualsLive': merged_tpl == lt},
}, indent=2))
