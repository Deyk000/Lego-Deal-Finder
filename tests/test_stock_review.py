import unittest
from dataclasses import replace
from backend.retailers.availability import Availability, StockEvidence, classify
from backend.retailers.ozone import inspect_offer


class EvidenceTests(unittest.TestCase):
    def test_notice_is_neutral_but_specific_conflicts_exclude(self):
        positive = StockEvidence(True, True, Availability.IN_STOCK, True, True)
        notice = replace(positive, generic_checkout_notice=True)
        self.assertEqual(classify(positive), classify(notice))
        self.assertEqual(classify(notice), Availability.IN_STOCK)
        for changes, expected in [
            ({'conflicting_product_evidence': True}, Availability.UNKNOWN),
            ({'ships_to_bulgaria': None}, Availability.UNKNOWN),
            ({'online_orderable': False}, Availability.UNKNOWN),
            ({'fresh': False}, Availability.STALE),
            ({'direct_online_state': Availability.OUT_OF_STOCK}, Availability.OUT_OF_STOCK),
        ]:
            with self.subTest(changes=changes):
                self.assertEqual(classify(replace(notice, **changes)), expected)

    def test_unrelated_json_cannot_confirm_identity(self):
        with self.assertRaises(ValueError):
            inspect_offer('<script type="application/ld+json">{"@type":"Review"}</script>',
                          'https://www.ozone.bg/product/example/', '00000')
