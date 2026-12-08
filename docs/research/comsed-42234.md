# Technic 42234 evidence

COMSED returned HTTP 200 on 8 December 2026 at 14:39 Sofia time. The exact listing presented €49.90 for a new set, structured InStock, the Bulgarian in-stock label, an enabled add-to-cart button and advertised delivery to a courier office. The promotion ran through 3 January 2027 and said it applied in shops and online while supplies lasted. A checkout or home-delivery total was not verified. The adapter limits freshness to one hour even when the promotion remains valid. [COMSED listing](https://comsed.net/lego-technic-42234-спортна-кола-dodge-viper-gts-r)

The exact LEGO Germany page identifies Dodge Viper GTS-R Sports Car and official asset 42234_Prod.png. SKU 6588583 was available to order in Germany and on backorder in Ireland. Neither product page had an explicit active lifecycle signal. The requested Bulgarian path redirected to the US page for SKU 6588584. Brickset corroborates both item numbers and lists a 1 August 2026 launch with the exit date unannounced. That absence does not establish Bulgarian lifecycle eligibility. [LEGO Germany](https://www.lego.com/en-de/product/dodge-viper-gts-r-sports-car-42234) · [LEGO Ireland](https://www.lego.com/en-ie/product/dodge-viper-gts-r-sports-car-42234) · [Brickset](https://brickset.com/sets/42234-1)

Raw captures remain outside Git in the private Cloud workspace under ../checks/comsed relative to the repository root.

| Capture | SHA-256 |
| --- | --- |
| COMSED | 90fb2774aca293d9db3da07c593dff43ffe2f28445d4ada132019097d50baa47 |
| LEGO Germany | 9a4fa8c7627bbae1916f1c9cfef6bd95c2c905797470c22641cd3ae71c815000 |
| LEGO Ireland | 2a500f9183b278436524849ffca8e89b37ee655de688b368408f2f85cca85003 |
| Brickset | bcdc8a6a48738e06f66688135edbe098cdd93bc4d2b71280fa79f5caad156463 |

Run `python3 -m backend.retailers.comsed PAGE` to enumerate candidates from a permitted captured page. To import a matched capture, pass `--url URL --number NUMBER --checked ORIGINAL_EPOCH` after syncing its official identity. Use `--reviewed` when the capture also confirms standard pricing and Bulgarian online delivery. Keep its original timestamp on replay. The source remains disabled by default while recurring access is unresolved. The existing active catalogue gate also requires qualifying lifecycle evidence for Bulgaria.
