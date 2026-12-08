import unittest
from backend.discovery import ProductLinks


class DiscoveryTests(unittest.TestCase):
    def test_exact_origin_region_and_repeatability(self):
        parser = ProductLinks('https://www.lego.com/en-bg/categories/new')
        anchors = """
            <a href="/en-bg/product/fixture-00001/?p=1">One</a>
            <a href="/en-bg/product/fixture-00001#gallery">Again</a>
            <a href="/en-us/product/fixture-00002">Other region</a>
            <a href="//example.org/en-bg/product/fixture-00003">External</a>
            <a href="/en-bg/product/unknown">Missing number</a>
        """
        parser.feed(anchors * 2)
        self.assertEqual(parser.urls, {'https://www.lego.com/en-bg/product/fixture-00001'})
