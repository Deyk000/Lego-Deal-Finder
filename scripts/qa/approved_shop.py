"""Check the approved shopping shell against a private local review export."""
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    page.goto('http://127.0.0.1:3242', wait_until='networkidle')
    def click(name):
        page.get_by_role('button', name=name, exact=True).click(timeout=5000)
    # The approved header and navigation are shared across the four shopping tabs.
    baseline = Image.open(root/'docs/screenshots/shop/en-light-390/Home.png').convert('RGB')
    rendered = Image.open(BytesIO(page.screenshot())).convert('RGB')
    for region in [(0,0,780,140),(0,1570,780,1688)]:
        assert not ImageChops.difference(baseline.crop(region),rendered.crop(region)).getbbox(),region
    click('Tab Deals');click('Deal sort');click('Savings (€)')
    assert page.get_by_test_id('page-Deals').get_by_role('button',name='McLaren P1™').is_visible()
    click('Tab Wishlist')
    assert page.get_by_text('€3.90 above target · Alerts on').is_visible()
    assert page.get_by_text('Target reached · Alerts on').is_visible()
    click('Tab Browse');click('Filter')
    page.get_by_role('textbox',name='Maximum price').fill('40')
    click('Technic')
    assert page.get_by_text('No matching sets').is_visible()
    click('Tab Home');click('McLaren P1™');click('Comparison basis')
    assert page.get_by_text('Delivered ↑').is_visible()
    click('History range');click('Inspect observations')
    assert page.get_by_test_id('page-Detail').get_by_text('2026-12-',exact=False).is_visible()
    browser.close()
    print('Approved chrome and shopping interactions passed')
