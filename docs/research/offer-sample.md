# Ozone sample observation
One public product response retrieved on 2026-12-07 at approximately 22:47 UTC for feasibility review. This observation is historical research and expires for purchasing decisions.

| Field | Observation |
|---|---|
| Identity | The [direct listing](https://www.ozone.bg/product/legor-icons-10281-darvo-bonsay/) names 10281 in the Product JSON-LD name. The [manufacturer](https://www.lego.com/en-us/product/bonsai-tree-10281) identifies Bonsai Tree 10281. Retailer SKU TYTY0024354N is a separate identifier. |
| Advertised price | Product.offers has price 36.99, currency EUR, seller Ozone.bg and NewCondition. |
| Inventory | Offer metadata says InStock. The delivery section warns that promotional stock may be exhausted when the order is completed. Physical shop availability appears separately. |
| Shipping | Metadata gives a EUR 0.00–4.99 range. The page also mentions free delivery. No destination-specific total established. |
| Purchasing decision | Online orderability, applicable conditions and delivery to a selected Bulgarian address are unresolved. Withhold from active comparisons, deals and alerts. No checkout or order submitted. |

To reproduce with permitted access, open the direct listing, select the JSON-LD Product with the exact canonical URL, compare name, currency, price and seller with the product-page details, then inspect the delivery and stock sections. Log a new timestamp. Never overwrite this observation with a later one.

## Reassessment
The promotional caveat describes a possibility shared by a class of orders. It is neutral evidence. A disabled purchase action explicitly marked sold out for this SKU, preorder-only delivery, inconsistent variant, or an authoritative zero online balance overrides positive structured stock. A general warning alone never overrides independent, fresh evidence for this exact offer. Conversely, physical store inventory and JSON-LD alone do not establish online orderability. The sample remains historical. Its unresolved online ordering and delivery conditions are the reasons it is withheld.

The read-only research adapter parses a supplied Ozone page without scheduling collection. Run `python3 -m backend.retailers.ozone FILE URL SET_NUMBER`. It returns raw observed fields only and fails closed on ambiguous identity. Tested against the original 10281 response.
