# SKEB Market: comparison with existing providers

Providers compared: Shopee Malaysia (general marketplace), GrabFood and GrabMart (food and goods delivery), Touch 'n Go eWallet (wallet with merchant offers and rewards), Lazada (general marketplace).
Evidence: public pages found by web search (see Sources) plus general knowledge of the apps. Items marked (check) were not confirmed from a source and should be verified in the live apps before they drive a decision.

## 1. Function comparison

| Area | Shopee / Lazada | GrabFood / GrabMart | Touch 'n Go eWallet | SKEB Market today | Gap or advantage |
|---|---|---|---|---|---|
| Halal | No halal filter found in search (check in app) | Halal preference and halal-only filter, halal badge; claims are Grab's own | Not a marketplace focus | Halal mark only while the certificate is valid; expired hides the mark; certificate number, issuer and expiry shown on the shop page | **Advantage**: the check is visible and expires. Gap: no saved halal preference that hides non-halal shops everywhere |
| Buyer protection | Shopee Guarantee holds payment until the buyer confirms receipt; return/refund window of about 15 days; Shopee Mall counterfeit guarantee; on-time guarantee | Refund through support | n/a | Pay at order, report a problem with a reason, seller payout only after Completed | Gap: no escrow window, no return/refund flow, no auto-release timer |
| Order tracking | Courier tracking with milestones | Live rider map and ETA | n/a | 4-stage tracker, time-based | Gap: not real; fine for prototype. Need real status from the seller side (already in Seller.jsx) |
| Student value | Vouchers, not student-specific (check) | Promos | Rewards points (GOrewards, 1 point per RM1, cannot be spent directly) | Student prices per product, STUDENT10, verified student status | **Advantage**, once SKEB ID provides real verification |
| Seller onboarding | Seller Centre, identity verification, education hub | Merchant app | Merchant QR | Apply form, admin review, halal certificate captured, sample dashboard and cash-out | Gap: no ID check, no product images, no variants, no shipping setup |
| Payment | Wallet, cards, bank, COD | Wallet, cards | Wallet | Pays from the SKEB current account, ledger entry with order reference | **Advantage**: one account; no top-up step |
| Loyalty | Coins, vouchers, flash sales | Grab rewards | GOrewards points | Three promo codes | Gap: no points or cashback; could link to SKEB Smart Money badges |
| Discovery | Search, categories, ranking, ads, live shopping | Cuisine, dish, promo filters | Merchant list | Search, 5 filters, deals strip | Gap: no sort, no wishlist, no recently viewed, no per-product reviews |
| Support | In-app chat with seller | Help centre | Help centre | Report a problem | Gap: no buyer-seller chat |

## 2. Design comparison

- Large marketplaces put search, banners and promotions first. SKEB Market starts with trust: halal, campus, student sellers and local SMEs as four tiles. Keep this; it is the difference.
- Shopee and Grab show photos on every product. We use icons. Product images are the biggest visual gap; the seller product form needs an image upload.
- Grab keeps the cart to one shop; so do we, with a swap prompt. Good.
- Checkout length: Shopee and Grab are two steps (cart, pay). Ours is cart, checkout with method, address, promo, then placed. Acceptable; address could be remembered from the account profile.
- Order screen: both competitors show status as a vertical timeline with times. Ours shows four dots without times.

## 3. Architecture comparison

| Concern | Large providers | SKEB Market now | Direction for a real build |
|---|---|---|---|
| Catalogue | Search index with ranking | Static arrays, filter in memory | Search service with halal and student facets |
| Orders | Event-driven order service, courier webhooks | Time-based stage, local storage | Order state machine owned by the server; seller and courier events |
| Money | Escrow, then settlement to seller | Immediate debit, payout when Completed | Hold in an escrow ledger account; release after the protection window |
| Halal data | Self-declared by the seller | Certificate number and expiry on the shop | Verify against the certifying body and re-check on a schedule |
| Student status | Third-party student verification (check) | Local flag with expiry | SKEB ID as the single source |
| Seller review | Manual plus automated checks | Application stays "Under review" | Admin portal and a decision audit trail |

## 4. Recommended improvements, ranked by value to the user

1. Product photos (buyers and sellers). Highest visual impact.
2. Escrow with a protection window and a return/refund request, which makes the existing report-a-problem flow real.
3. Saved halal preference: one switch that hides non-halal shops across the module.
4. Order timeline with times and a push alert at each stage.
5. Sort (price, rating, nearest) and per-product reviews.
6. Buyer-seller chat or a templated message.
7. Cashback or points tied to SKEB Smart Money activity.
8. Remembered delivery address and scheduled pickup time for campus stalls.

Keep as they are: trust-first home, expiring halal certificate, student prices, one-account payment, seller payout only after completion.

## Sources
- Shopee Guarantee: https://help.shopee.com.my/portal/4/article/78775-[Order-Protection]-What-is-Shopee-Guarantee
- Shopee guarantee period: https://www.bigseller.pro/blog/articleDetails/4200/shopee-guarantee-period.htm
- Shopee On-Time Guarantee: https://sg.finance.yahoo.com/news/shopee-prioritises-seamless-shopping-experience-082000531.html
- Grab halal food delivery: https://www.grab.com/my/food/halal-food-delivery-malaysia/
- GrabFood diets: https://www.grab.com/inside-grab/stories/simplifying-food-discovery-for-every-diet/
- Delivery platform comparison (third party): https://klikit.io/en/resources/comparisons/delivery-platforms-comparison-malaysia
- Touch 'n Go GOrewards: https://soyacincau.com/2023/11/08/tng-ewallet-gorewards-loyalty-points-officially-launched/
- Touch 'n Go on Lazada (2019): https://soyacincau.com/2019/10/30/lazada-touch-n-go-ewallet-malaysia/
