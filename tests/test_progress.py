"""Run against a local static server: python -m http.server 8765
Then python tests/test_progress.py (requires Playwright and Chromium).
Uses synthetic records only.
"""
from playwright.sync_api import sync_playwright
import json
import os
from datetime import datetime

BASE = 'http://127.0.0.1:8765/'
legacy = {
    'students': [
        {'id':'s1','code':'DJ-0001','name':'Test One','belt':'White','phone':'','fee':200,'day':5,'start':'2026-12','joined':'2026-12-01','tours':[{'id':'t1','date':'2026-12-02','name':'Test tournament','type':'Kata','place':'1'}]},
        {'id':'s2','code':'DJ-0002','name':'Test Two','belt':'Yellow','phone':'','fee':300,'day':5,'start':'2026-12','joined':'2026-12-01'}],
    'att':{'2026-11-30':['s1'],'2026-12-02':['s1'],'2026-12-03':['s2']},
    'paid':{'s1':['2026-12']},'rem':{'s1|2026-12':'test'},'ledger':[{'id':'l1','date':'2026-12-02','type':'income','amount':200,'note':'test'}],
    'amt':{'s1|2026-12':200},'bills':{},'settings':{'sid':2,'dojo':'Test dojo'}
}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    ctx.route('https://**/*',lambda route: route.abort())
    page = ctx.new_page()
    errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog',lambda d:d.accept())
    page.clock.set_fixed_time(datetime(2026,12,27,12))
    page.goto(BASE)
    page.evaluate('(data)=>localStorage.setItem("dojo-manager-v1", JSON.stringify(data))',legacy)
    page.reload()
    def stored(): return page.evaluate('JSON.parse(localStorage.getItem("dojo-manager-v1"))')
    for k in ['students','att','paid','rem','ledger','amt','bills']:
        assert stored()[k] == legacy[k], k
    page.locator('nav [data-t=students]').click()
    page.locator('[data-open=s1]').first.click()
    assert page.locator('#progress-section').is_visible()
    assert page.evaluate('DojoProgress.attendance(find("s1"),"2026-12")') == {'present':1,'held':2,'percent':50}
    form=page.locator('#progressf')
    form.locator('[name=date]').fill('2026-12-02')
    for i,n in enumerate([80,70,60,50,40,90]):
        form.locator(f'[name=skill{i}]').fill(str(n))
    form.locator('[name=remarks]').fill('<img src=x onerror=alert(1)> test')
    form.locator('button').click()
    assert stored()['students'][0]['assessments'][0]['scores'] == [80,70,60,50,40,90]
    assert not page.locator('#progress-section img').count()
    assert '65%' in page.locator('#progress-section').inner_text()
    assert 'assessments' not in stored()['students'][1]
    belt=page.locator('#beltf')
    belt.locator('[name=belt]').select_option('Yellow')
    belt.locator('[name=date]').fill('2026-12-03')
    belt.locator('[name=note]').fill('Passed grading')
    belt.locator('button').click()
    assert stored()['students'][0]['belt'] == 'Yellow'
    assert stored()['students'][0]['beltHistory'][0]['from']=='White'
    page.locator('#editf [name=belt]').select_option('Orange')
    page.locator('#editf [type=submit]').click()
    assert stored()['students'][0]['belt']=='Orange'
    assert len(stored()['students'][0]['beltHistory'])==2
    for k in ['att','paid','rem','ledger','amt','bills']:
        assert stored()[k] == legacy[k], k
    backup=page.evaluate('bkText()')
    assert json.loads(backup)['data']['students'][0]['assessments']
    page.reload()
    page.locator('nav [data-t=students]').click()
    page.locator('[data-open=s1]').first.click()
    assert '65%' in page.locator('#progress-section').inner_text()
    assert page.evaluate('(b)=>applyBackup(b)',backup)
    assert stored()['students'][0]['belt']=='Orange'
    assert stored()['students'][1]==legacy['students'][1]
    assert page.locator('#install-app').is_visible()
    page.evaluate('navigator.serviceWorker.ready')
    page.reload()
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    ctx.set_offline(True)
    page.reload()
    page.locator('nav [data-t=students]').click()
    page.locator('[data-open=s1]').first.click()
    assert '65%' in page.locator('#progress-section').inner_text()
    assert not errors, errors
    ctx.set_offline(False)
    browser.close()
print('PASS: legacy data, student isolation, attendance, assessments, escaped remarks, belt grading, backup, reload, install button and offline app.')
