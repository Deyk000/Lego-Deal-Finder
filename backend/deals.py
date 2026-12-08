"""Compute an explainable saving using only complete, comparable price evidence."""
from statistics import median_low


def evaluate(offers, history, msrp=None, region=None, today=None):
    if not offers:
        return None
    cheapest = offers[0]
    price = cheapest['price_eur_cents']
    older = [point['price_eur_cents'] for point in history if point['day'] < today] if today else []
    comparisons = []
    if len(older) >= 7:
        comparisons.append(('historical_median', median_low(older), price, [], 'item'))
    if type(msrp) is int and msrp > 0 and region in ('DE','IE'):
        comparisons.append(('lego_list_price_' + region.lower(), msrp, price, [], 'item'))
    complete_shipping = all(offer['shipping_eur_cents'] is not None for offer in offers)
    ordered = sorted(offers, key=lambda offer: offer['price_eur_cents'] + (offer['shipping_eur_cents'] or 0)) if complete_shipping else offers
    best = ordered[0]
    competitor = next((offer for offer in ordered if offer['retailer'] != best['retailer']), None)
    if competitor:
        shipping = (lambda offer: offer['shipping_eur_cents']) if complete_shipping else (lambda _: 0)
        comparisons.append(('retailer_comparison', competitor['price_eur_cents'] + shipping(competitor),
                            best['price_eur_cents'] + shipping(best),
                            [competitor['valid_until'], best['valid_until']],
                            'delivered' if complete_shipping else 'item'))
    for basis, reference, amount, limits, mode in comparisons:
        savings = reference - amount
        if reference > 0 and savings >= 200 and savings*100 >= reference*10:
            return dict(basis=basis, reference_eur_cents=reference, price_eur_cents=amount,
                        savings_eur_cents=savings, discount=savings*100//reference, comparison=mode,
                        valid_until=min([cheapest['valid_until'],*limits]))
    return None
