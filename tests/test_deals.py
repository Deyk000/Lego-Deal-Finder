import unittest

from backend.deals import evaluate


def offer(store, price, shipping=None, until=100):
    return {'retailer':store, 'price_eur_cents':price, 'shipping_eur_cents':shipping, 'valid_until':until}


class DealTest(unittest.TestCase):
    def test_reference_choice_and_samples(self):
        offers = [offer('COMSED',3000), offer('Ozone',5000,until=90)]
        self.assertEqual(evaluate(offers, [], 4500, 'DE')['basis'], 'lego_list_price_de')
        self.assertEqual(evaluate(offers, [], 4500, 'US')['valid_until'], 90)
        history = [{'day':f'2026-12-0{i}', 'price_eur_cents':4000} for i in range(1,8)]
        self.assertEqual(evaluate(offers, history, 4500, 'DE', '2026-12-08')['basis'], 'historical_median')
        self.assertIsNone(evaluate(offers[:1], history[:6], today='2026-12-08'))

    def test_shipping_basis(self):
        a,b = offer('A',3000,1500),offer('B',3500,0)
        deal = evaluate([a,b], [])
        self.assertEqual((deal['comparison'],deal['price_eur_cents']),('delivered',3500))
        self.assertEqual(evaluate([offer('A',3000),offer('B',4000,0)], [])['comparison'],'item')
