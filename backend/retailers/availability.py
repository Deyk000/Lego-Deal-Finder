"""Resolve a direct retailer's online stock evidence for one exact listing."""
from dataclasses import dataclass
from enum import StrEnum


class Availability(StrEnum):
    IN_STOCK = 'confirmed_in_stock'
    OUT_OF_STOCK = 'out_of_stock'
    PREORDER = 'preorder'
    BACKORDER = 'backorder'
    UNKNOWN = 'unknown'
    STALE = 'stale'


@dataclass(frozen=True)
class StockEvidence:
    fresh: bool
    exact_listing: bool
    direct_online_state: Availability
    online_orderable: bool | None
    ships_to_bulgaria: bool | None
    conflicting_product_evidence: bool = False
    generic_checkout_notice: bool = False


def classify(evidence: StockEvidence) -> Availability:
    if not evidence.exact_listing:
        return Availability.UNKNOWN
    if not evidence.fresh:
        return Availability.STALE
    if evidence.direct_online_state in (Availability.OUT_OF_STOCK, Availability.PREORDER, Availability.BACKORDER):
        return evidence.direct_online_state
    if evidence.conflicting_product_evidence or not evidence.online_orderable or not evidence.ships_to_bulgaria:
        return Availability.UNKNOWN
    # General notices are retained as context. They carry no SKU-specific signal.
    return evidence.direct_online_state
