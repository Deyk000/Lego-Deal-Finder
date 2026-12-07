"""Capture the opt-in Expo review render served at localhost:3241."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageOps, ImageDraw, ImageFont

out = Path(__file__).parent
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in (360, 390):
        page = browser.new_page(viewport={'width': width, 'height': 820}, device_scale_factor=1)
        page.goto('http://127.0.0.1:3241')
        button = lambda name: page.get_by_role('button', name=name, exact=True)
        for style in ('Folio', 'Lightbox', 'Index'):
            button('Choose direction').click()
            button(style).click()
            button('Home').click()
            for screen in ('Home','Browse','Detail','Wishlist','Scan'):
                if screen == 'Detail':
                    button('Inspect Fallingwater').click()
                    button('Save to wishlist').click()
                elif screen != 'Home':
                    button(screen).click()
                page.wait_for_timeout(200)
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                page.screenshot(path=out / f'{style.lower()}-{screen.lower()}-{width}.png')
                if screen == 'Scan':
                    page.get_by_role('textbox', name='Enter set number').fill('21005')
                    button('Confirm Fallingwater').click()
                    button('Remove from wishlist').click()
            button('Home').click()
        page.close()
    browser.close()
sheet = Image.new('RGB',(3*390+4*20,880),'#e2dfd8')
draw = ImageDraw.Draw(sheet)
for i, style in enumerate(('Folio','Lightbox','Index')):
    x = 20 + i*410
    draw.text((x,8), style, font=ImageFont.truetype('DejaVuSans.ttf',20),fill='#212327')
    sheet.paste(Image.open(out/f'{style.lower()}-home-390.png'), (x,42))
sheet.save(out/'directions.jpg', quality=92)
