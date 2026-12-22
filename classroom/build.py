"""Build the Ubuntu classroom preview from the verified 1.5.0 installer."""
from pathlib import Path
import hashlib, json, shutil, subprocess, tempfile

root=Path(__file__).resolve().parent.parent
deb=root/'fredom_1.7.0_amd64.deb'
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
def change(text,old,new):
    if text.count(old)!=1:
        raise SystemExit('Source mismatch at '+old)
    return text.replace(old,new)
module+='\n'+(root/'classroom/smart.js').read_text()
html=change(html,anchor,module+'\n'+anchor)
html=change(html,'endPreview();commitInk([...state().items,a.line],a.line)','endPreview();completeStroke(a.line)')
html=change(html,'function selectGroup(items){',"""function selectGroup(items){
 const pensOnly=items.length>0&&items.every(p=>p.kind==='Pen')
 $('#inkConvert').hidden=!pensOnly
 $('#inkCorrect').hidden=!pensOnly||items.length!==1""")
html=change(html,"if(tableDlg.open||e.target===cellField)return","if($('#inkReview').open||tableDlg.open||e.target===cellField)return")
reader.write_text(html)
main=app/'main.cjs'
preload=app/'preload.cjs'
preload.write_text(change(preload.read_text(),"(png,lang)=>ipcRenderer.invoke('ocr-page',png,lang)","(png,lang,line=false)=>ipcRenderer.invoke('ocr-page',png,lang,line)"))
backend=change(main.read_text(),"async(e,png,lang)=>","async(e,png,lang,line=false)=>")
backend=change(backend,"'--dpi','240','-c'","'--dpi','240','--psm',line===true?'7':'3','-c'")
main.write_text(backend)
for target in [main,preload]:
    subprocess.run(['node','--check',target],check=True)
meta=app/'package.json'
info=json.loads(meta.read_text())
info['version']='1.7.0'
meta.write_text(json.dumps(info))
control=pkg/'DEBIAN/control'
control.write_text(control.read_text().replace('Version: 1.5.0','Version: 1.7.0'))
(pkg/'opt/fredom/chrome-sandbox').chmod(0o4755)
subprocess.run(['dpkg-deb','--root-owner-group','-Zgzip','-z4','--build',pkg,deb],check=True)
print('Ubuntu SHA256',hashlib.sha256(deb.read_bytes()).hexdigest())
