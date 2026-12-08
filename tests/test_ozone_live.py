import json
import unittest

from backend.retailers.ozone_live import inspect


URL = 'https://www.ozone.bg/product/lego-test-10343/'
PRODUCT = {'@type': 'Product', 'name': 'Mini Orchid (10343)', 'mpn': '10343', 'brand': {'name':'LEGO'},
           'offers': {'url': URL, 'seller': {'name':'Ozone.bg'}, 'priceCurrency': 'EUR',
                      'itemCondition': 'https://schema.org/NewCondition', 'availability': 'https://schema.org/InStock',
                      'price':'24.51'}}
CAPTURE = (f'<script type="application/ld+json">{json.dumps(PRODUCT)}</script>'
           '<tr><th>Каталожен номер</th><td>10343</td></tr><tr><th>Баркод</th><td>5702017814643</td></tr>'
           '<p class="availability in-stock stock_tooltip" id="availability-holder">На склад</p>'
           '<p class="type-of-delivery address-delivery"><span class="delivery-type">Доставка</span>'
           '<span class="delivery-dates">от <span>11.12.2026</span></span></p>'
           '<a class="button checkout-color add-to-cart product_cart_12" href="javascript:;" '
           'onclick="productAddToCartForm.submit(this)">Купи</a>'
           '<span class="price" id="product-price-12">24<span class="precision">,51</span> €</span>')


class OzoneLiveTest(unittest.TestCase):
    def test_exact_price_barcode_and_stock(self):
        state, price, verified, evidence = inspect(CAPTURE.encode(), URL, '10343')
        self.assertEqual((state, price, verified, evidence['gtin']), ('in_stock', 2451, True, '5702017814643'))
        self.assertEqual(inspect(CAPTURE.replace('checkout-color', 'disabled').encode(), URL, '10343')[0], 'unknown')
        self.assertEqual(inspect(CAPTURE.replace('InStock', 'OutOfStock').encode(), URL, '10343')[0], 'out_of_stock')
        with self.assertRaises(ValueError):
            inspect(CAPTURE.replace(',51', ',99').encode(), URL, '10343')
