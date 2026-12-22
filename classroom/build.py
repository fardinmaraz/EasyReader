"""Build the Ubuntu classroom preview from the verified 1.5.0 installer."""
from pathlib import Path
import hashlib, json, shutil, subprocess, tempfile

root=Path(__file__).resolve().parent.parent
deb=root/'fredom_1.6.0_amd64.deb'
pkg=root/'pkg'
if pkg.exists():
    raise SystemExit('Use a clean checkout without a pkg directory')
with tempfile.TemporaryDirectory() as tmp:
    original=Path(tmp)/'original.deb'
    digest=hashlib.sha256()
    with original.open('wb') as target:
        for i in range(1,4):
            data=(root/'ubuntu'/f'part{i}.bin').read_bytes()
            digest.update(data)
            target.write(data)
    if digest.hexdigest()!='b1d144017391a26bb90b849eaa3a72e728fae641389e75c984285ba18b724b2c':
        raise SystemExit('Expected the official 1.5.0 base package')
    subprocess.run(['dpkg-deb','-R',original,pkg],check=True)
app=pkg/'opt/fredom/resources/app'
reader=app/'fredom.html'
html=reader.read_text()
anchor='function commitInk(items,added){'
if html.count(anchor)!=1 or 'id="hideTools"' not in html:
    raise SystemExit('Unexpected classroom source')
module=(root/'classroom/presenter.js').read_text()
reader.write_text(html.replace(anchor,module+'\n'+anchor))
meta=app/'package.json'
info=json.loads(meta.read_text())
info['version']='1.6.0'
meta.write_text(json.dumps(info))
control=pkg/'DEBIAN/control'
control.write_text(control.read_text().replace('Version: 1.5.0','Version: 1.6.0'))
(pkg/'opt/fredom/chrome-sandbox').chmod(0o4755)
subprocess.run(['dpkg-deb','--root-owner-group','-Zgzip','-z4','--build',pkg,deb],check=True)
print('Ubuntu SHA256',hashlib.sha256(deb.read_bytes()).hexdigest())
