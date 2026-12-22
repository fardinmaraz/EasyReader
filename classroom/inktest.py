import time, urllib.request, math
from playwright.sync_api import sync_playwright
for i in range(45):
    try:
        urllib.request.urlopen('http://127.0.0.1:9256/json').read()
        break
    except Exception:time.sleep(1)
with sync_playwright() as pw:
    browser=pw.chromium.connect_over_cdp('http://127.0.0.1:9256')
    t=browser.contexts[0].pages[0]
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.set_default_timeout(15000)
    t.wait_for_selector('#teach')
    t.wait_for_load_state("domcontentloaded")
    data=t.evaluate("""async()=>{
      const d=await PDFLib.PDFDocument.create()
      d.addPage([800,500])
      return Array.from(await d.save())
    }""")
    t.set_input_files('#lessonFile',{'name':'math.pdf','mimeType':'application/pdf','buffer':bytes(data)})
    t.wait_for_selector('#ink')
    t.wait_for_timeout(850)
    t.click('#optionsButton')
    t.check('#autoShape')
    t.click('#optionsButton')
    def stored():
        return t.evaluate("""()=>Object.keys(localStorage).filter(k=>k.startsWith('folio:class:')).flatMap(k=>JSON.parse(localStorage[k]))""")
    def stroke(points):
        r=t.locator('#ink').bounding_box()
        x,y=r['x']+r['width']*.25,r['y']+r['height']*.3
        t.mouse.move(x+points[0][0],y+points[0][1])
        t.mouse.down()
        for u,v in points[1:]:t.mouse.move(x+u,y+v,steps=4)
        t.mouse.up()
    for board in (False,True):
        if board:
            t.click('#whiteboard')
            t.wait_for_timeout(750)
            t.click('#optionsButton')
            t.check('#autoShape')
            t.click('#optionsButton')
        t.click('#lessonTools [title="Pen"]')
        for kind,points in [('Box',[(0,0),(158,3),(162,99),(2,102),(0,2)]),
                            ('Line',[(0,0),(80,2),(155,1)]),
                            ('Oval',[(100+80*math.cos(i*math.pi/10),80+58*math.sin(i*math.pi/10)) for i in range(21)])]:
            stroke(points)
            marks=stored()
            assert any(m['kind']==kind for m in marks),str(marks)[:350]
            t.click('#undoLesson')
            assert any(m['kind']=='Pen' for m in stored())
            t.click('#undoLesson')
        t.click('#optionsButton')
        t.uncheck('#autoShape')
        t.click('#optionsButton')
        for seg in [[(0,0),(0,80)],[(52,0),(52,80)],[(0,40),(52,40)],[(85,0),(85,80)]]:
            stroke(seg)
        t.click('#lessonTools [title="Select"]')
        t.keyboard.press('Control+a')
        t.click('#inkConvert')
        for attempt in range(100):
            if 'Reading handwriting' not in t.inner_text('#inkMessage'):break
            t.wait_for_timeout(100)
        assert 'Reading handwriting' not in t.inner_text('#inkMessage')
        print('Ink dialog errors',errors)
        print('English engine', t.input_value('#inkResult'))
        t.select_option('#inkLang','digits')
        assert t.input_value('#inkResult').endswith('1'), t.input_value('#inkResult')
        t.select_option('#inkLang','caps')
        assert t.input_value('#inkResult')=='HI', t.input_value('#inkResult')
        t.fill('#inkResult','Hi class')
        t.click('#useReading')
        assert any(m.get('text')=='Hi class' for m in stored())
        t.click('#undoLesson')
        assert sum(m['kind']=='Pen' for m in stored())==4
        t.click('#redoLesson')
        print('Whiteboard' if board else 'PDF','passed')
    assert not errors,errors
