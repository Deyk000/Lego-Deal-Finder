"""Render all six screens from the private Expo export served on loopback:3242."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont

out = Path("/tmp/brickwatch-shopping-captures")
out.mkdir(exist_ok=True)
screens = ('Home','Browse','Deals','Wishlist','Details','Scanner')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in (390,320):
        for locale in ('en','bg'):
            for theme in ('light','dark'):
                page=browser.new_page(viewport={'width':width,'height':844},device_scale_factor=2)
                errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                page.goto('http://127.0.0.1:3242',wait_until='networkidle')
                btn=lambda label:page.get_by_role('button',name=label,exact=True)
                def click(label):btn(label).click(timeout=6000)
                if theme=='dark' or locale=='bg':
                    click('Settings')
                    if theme=='dark':click('Theme')
                    if locale=='bg':click('Language')
                    click('Close panel')
                directory=out/f'{locale}-{theme}-{width}'
                directory.mkdir(exist_ok=True)
                for screen in screens:
                    if screen=='Details':
                        click('Tab Home')
                        click('McLaren P1™')
                    else:click('Tab '+('Scan' if screen=='Scanner' else screen))
                    page.wait_for_timeout(175)
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    page.screenshot(path=directory/(screen+'.png'))
                    if screen=='Details':
                        body=page.get_by_test_id('page-Detail')
                        height=body.evaluate('e=>e.scrollHeight-e.clientHeight+innerHeight')
                        page.set_viewport_size({'width':width,'height':height+3})
                        page.screenshot(path=directory/'Details-complete.png')
                        page.set_viewport_size({'width':width,'height':844})
                        click('Photo 2')
                        click('Set target')
                        page.get_by_role('textbox',name='Target amount').fill('309,99')
                        click('Save target')
                click('Try sample');click('Compare prices')
                click('Tab Browse');click('Filter');click('Technic');click('Sort')
                field=page.get_by_role('textbox');field.fill('42172')
                click('Tab Scan');click('Close scan')
                assert field.input_value()=='42172'
                click('#42172')
                assert btn('Photo 1').is_visible()
                detail=page.get_by_test_id('page-Detail')
                position=detail.evaluate('e => { e.scrollTop=e.scrollHeight; return e.scrollTop; }')
                assert position>0
                click('Tab Scan');click('Close scan')
                assert abs(detail.evaluate('e=>e.scrollTop')-position)<2
                if width==390 and locale=='en' and theme=='light':
                    click('Tab Wishlist')
                    click('#10334')
                    assert page.get_by_text('Retired · no current offers',exact=True).is_visible()
                    click('Back')
                    for set_id in ('10334','42172','10311','75375'):
                        click('Remove '+set_id)
                    assert page.get_by_text('Save sets to track their prices',exact=True).is_visible()
                    page.screenshot(path=directory/'Wishlist-empty.png')
                    click('Tab Browse');click('Filter');click('All')
                    page.get_by_role('textbox').fill('75439')
                    click('#75439')
                    detail.get_by_text('More observations needed').scroll_into_view_if_needed()
                    page.screenshot(path=directory/'History-pending.png')
                assert not errors,errors
                page.close()
                print(directory.name,flush=True)
    browser.close()

font=ImageFont.truetype('DejaVuSans.ttf',30)
sheet=Image.new('RGB',(3*780+80,2*1688+150),'#dadbd6')
draw=ImageDraw.Draw(sheet)
for i,name in enumerate(screens):
    x=20+(i%3)*800;y=15+(i//3)*1750
    draw.text((x,y),name,font=font,fill='#202421')
    sheet.paste(Image.open(out/'en-light-390'/(name+'.png')),(x,y+40))
sheet.save(out/'overview.jpg',quality=94)
