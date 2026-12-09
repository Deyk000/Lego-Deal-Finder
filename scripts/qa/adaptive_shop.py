"""Exercise the local production Web export at compact and expanded widths."""
import argparse
import json
import os
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://127.0.0.1:3000')
parser.add_argument('--captures', type=Path, required=True)
args = parser.parse_args()
args.captures.mkdir(parents=True, exist_ok=True)
with urlopen(args.url + '/catalogue?limit=100') as response:
    items = json.load(response)['items']
assert len(items) >= 12, 'Live catalogue must contain enough rows for the viewport test'
item = next((row for row in items if row['set_number'] == '10281'), items[0])
item_number = item['set_number']
item_name = item['name']

with sync_playwright() as pw:
    proxy = os.environ.get('HTTPS_PROXY')
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'],
        proxy={'server':proxy,'bypass':'localhost,127.0.0.1'} if proxy else None)
    page = browser.new_page(ignore_https_errors=bool(proxy), viewport={'width': 390, 'height': 844})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(args.url)

    def click(name, scope=page):
        scope.get_by_role('button', name=name, exact=True).click(timeout=7000)

    def resize(width, height):
        page.set_viewport_size({'width': width, 'height': height})
        page.wait_for_function('(size) => innerWidth === size[0] && innerHeight === size[1]', arg=[width, height])

    def no_overflow():
        page.wait_for_function('document.documentElement.scrollWidth <= innerWidth + 1')

    def fit_columns(columns):
        page.wait_for_function('''expected => {
          const grid=document.querySelector('[data-testid="browse-grid"]');
          if (!grid || !grid.clientWidth || grid.children.length<4) return false;
          const box=grid.getBoundingClientRect();
          const positions=Array.from(grid.children).slice(0,5).map(node=>node.getBoundingClientRect());
          return positions.filter(pos=>Math.abs(pos.top-positions[0].top)<1).length===expected &&
            positions.every(pos=>pos.left>=box.left-1 && pos.right<=box.right+1);
        }''', arg=columns)

    browse = page.get_by_test_id('page-Browse')
    detail = page.get_by_test_id('page-Detail')
    click('Tab Browse')
    for width, expected in [(280,1),(320,2),(360,2),(390,2),(412,2),(600,3),(673,3),(720,3),(768,3),(840,4),(1024,4)]:
        resize(width, 812)
        fit_columns(expected)
        no_overflow()
    resize(390, 844)
    fit_columns(2)
    page.screenshot(path=args.captures/'compact-browse.png')
    resize(673, 812)
    click(item_name, browse)
    detail.get_by_text(item_name, exact=True).first.wait_for()
    assert browse.is_visible()
    box_browse, box_detail = browse.bounding_box(), detail.bounding_box()
    assert box_browse['x'] + box_browse['width'] <= box_detail['x'] + 1
    assert 265 <= box_browse['width'] <= 335, box_browse
    fit_columns(2)
    page.screenshot(path=args.captures/'fold-unfolded-browse-detail.png')
    history=detail.get_by_text('Price history',exact=True)
    history.scroll_into_view_if_needed()
    page.screenshot(path=args.captures/'fold-unfolded-price-history.png')
    click('Comparison basis', detail)
    detail.get_by_text('Delivered ↑', exact=True).wait_for()
    resize(344, 882)
    browse.wait_for(state='hidden')
    detail.get_by_text('Delivered ↑', exact=True).wait_for()
    page.screenshot(path=args.captures/'fold-cover-detail.png')
    resize(812, 460)
    browse.wait_for()
    detail.get_by_text('Delivered ↑', exact=True).wait_for()
    click('Set target', detail)
    draft=page.get_by_role('textbox', name='Target amount')
    draft.fill('59,50')
    resize(344, 440)
    assert draft.input_value()=='59,50'
    page.wait_for_function('JSON.parse(localStorage.getItem("brickwatch.shop.session.v1")).value === "59,50"')
    page.reload()
    draft.wait_for()
    assert draft.input_value()=='59,50'
    click('Save target')
    click('Tab Wishlist')
    page.get_by_test_id('page-Wishlist').get_by_text(item_name, exact=True).wait_for()
    click('Tab Browse')
    click('Filter', browse)
    browse.get_by_role('textbox', name='Maximum price').fill('999')
    click('Sort', browse)
    search=browse.get_by_role('textbox', name='Search sets or set number')
    search.fill(item_number)
    resize(768, 600)
    assert search.input_value()==item_number
    assert browse.get_by_role('textbox', name='Maximum price').input_value()=='999'
    browse.get_by_text('Lowest price ↑', exact=True).wait_for()
    page.wait_for_function('(n) => JSON.parse(localStorage.getItem("brickwatch.shop.session.v1")).browse.query === n', arg=item_number)
    page.reload()
    search.wait_for()
    assert search.input_value()==item_number
    assert browse.get_by_role('textbox', name='Maximum price').input_value()=='999'
    click('Tab Scan')
    click('Manual entry')
    entry=page.get_by_role('textbox',name='Set number')
    entry.fill(item_number)
    page.get_by_text('Confirm match',exact=True).first.wait_for()
    resize(720, 340)
    assert entry.input_value()==item_number
    page.screenshot(path=args.captures/'landscape-scanner.png')
    click('Close scan')
    assert search.input_value()==item_number
    click('Settings')
    click('Theme')
    click('Language')
    panel=page.get_by_test_id('shop-panel')
    panel.get_by_text('Настройки',exact=True).wait_for()
    page.screenshot(path=args.captures/'short-settings-bg-dark.png')
    click('Close panel')
    resize(673, 812)
    click(item_name, browse)
    detail.get_by_text(item_name, exact=True).first.wait_for()
    page.screenshot(path=args.captures/'fold-unfolded-bg-dark.png')
    click('Back', detail)
    search= browse.get_by_role('textbox', name='Търси по име или номер')
    search.fill('')
    for destination in ('Home','Browse','Deals','Wishlist'):
        click('Tab '+destination)
        page.get_by_test_id('page-'+destination).wait_for()
        no_overflow()
    click('Tab Browse')
    click('Filter', browse)
    pane=page.get_by_test_id('page-Browse')
    pane.evaluate('(node) => {node.scrollTop=500;}')
    page.wait_for_function('JSON.parse(localStorage.getItem("brickwatch.shop.session.v1")).offsets.Browse >= 450')
    resize(812,550)
    assert pane.evaluate('(node) => node.scrollTop') >= 450
    page.reload()
    pane.wait_for()
    page.wait_for_function('document.querySelector(\'[data-testid="page-Browse"]\').scrollTop >= 450')
    resize(320,600)
    page.evaluate("""() => {
      for (const text of document.querySelectorAll('[dir=auto]')) {
        text.style.fontSize = parseFloat(getComputedStyle(text).fontSize)*1.4 + 'px';
      }
    }""")
    no_overflow()
    click('Settings')
    panel.get_by_text('Настройки',exact=True).wait_for()
    panel.get_by_text('Тъмна',exact=False).wait_for()
    click('Close panel')
    assert errors==[], errors
    browser.close()
print('11 responsive widths, resizing, two-pane Browse, both languages/themes, short Settings and scanner, and reload restoration passed.')
