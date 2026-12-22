from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import threading
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**k):
        super().__init__(*a,directory='pkg/opt/fredom/resources/app',**k)

server=ThreadingHTTPServer(('127.0.0.1',0), Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch()
    t=b.new_page(viewport={'width':1366,'height':800})
    t.set_default_timeout(18000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('dialog',lambda d:d.accept())
    t.goto('http://127.0.0.1:%s/fredom.html'%server.server_port)
    data=t.evaluate("""async()=>{
      const d=await PDFLib.PDFDocument.create()
      for(const word of ['Question','Answer'])d.addPage([800,500]).drawText(word,{x:100,y:285,size:42})
      return Array.from(await d.save())
    }""")
    t.set_input_files('#lessonFile',{'name':'quiz.pdf','mimeType':'application/pdf','buffer':bytes(data)})
    t.wait_for_selector('#ink')
    t.wait_for_function("document.querySelector('#lessonPage').width>400")
    t.wait_for_timeout(650)
    t.click('#showPresenter')
    def tool(k):t.click('[data-aid="'+k+'"]')
    def center():
        r=t.locator('#ink').bounding_box()
        return r['x']+r['width']/2,r['y']+r['height']/2
    x,y=center()
    tool('light')
    t.mouse.move(x,y)
    t.wait_for_function("document.querySelector('#presentFx').style.background.includes('radial-gradient')")
    tool('lens')
    t.mouse.move(x+2,y)
    t.wait_for_function("document.querySelector('#presentLens').height>160")
    tool('blind')
    t.mouse.click(x,y)
    assert 40<=int(t.input_value('#presentAdjustment input'))<=60
    t.click('#presentNext')
    t.wait_for_function("document.querySelector('#lessonNumber').value==='2'")
    t.click('#presentPrev')
    t.wait_for_function("document.querySelector('#lessonNumber').value==='1'")
    t.wait_for_timeout(500)
    tool('stamp')
    t.mouse.click(*center())
    t.wait_for_selector('#undoLesson:enabled')
    t.click('#undoLesson')
    assert t.is_disabled('#clearLesson')
    t.click('#redoLesson')
    assert t.is_enabled('#clearLesson')
    t.click('#presentClose')
    t.click('#hideTools')
    t.wait_for_selector('#classroom.compact #showPresenter')
    t.click('#showPresenter')
    tool('blind')
    t.keyboard.press('Escape')
    assert t.is_hidden('#presentPanel')
    t.click('#restoreTools')
    t.wait_for_timeout(800)
    with t.expect_download() as dl:t.click('#shareLesson')
    dl.value.save_as('marked.pdf')
    assert Path('marked.pdf').read_bytes().startswith(b'%PDF')
    assert b'/Subtype /Image' in Path('marked.pdf').read_bytes()
    assert not errors,errors
    b.close()
server.shutdown()
print('Classroom checks passed')
