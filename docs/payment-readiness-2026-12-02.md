# Payment readiness audit — December 2, 2026

Decision: manual payment recording has focused regression coverage. Integrated card processing is sandbox-only and is not ready to enable for pilot shops on Live. No Live data, keys, functions, or settings changed during this audit.

| Check | Finding | Release consequence |
| --- | --- | --- |
| Edge Function / repository synchronization | Test shop-online-payments version 8 index.ts exactly matches repository source at 5a29a93. | No missing deployed patch found. |
| Live database lifecycle | Frontend points Live at amikoqrqutnpojtcyjlx. Connected Supabase access denies this project; it is absent from accessible project inventory. | Live migration/function/security state remains unverified. No migration applied. |
| Merchant onboarding / money destination | One manually provisioned merchant mapping in Test. Checkout uses Stripe-Account for direct charges. No Connect onboarding, account readiness, payout-status UI, or merchant-disconnect workflow found. | Build shop onboarding and verify each shop can charge and receive payouts before enabling. Direct-charge funds belong to the connected Stripe account; bank payout configuration/status must be verified there. |
| Partial payments / split tender | Ledger supports separate cash/card/check/bank-transfer/other entries, exact cents, remaining balance, immutable history, same-request replay, and whole-entry reversals. | Focused local SQL/UI/recovery tests pass. Manual card entries record external receipts; they do not charge a card. |
| Stripe partial amount | prepare_shop_payment_checkout reserves the entire outstanding balance; browser amount is ignored. | Supports checkout of the remaining balance after earlier manual receipts, not a customer-selected partial card amount or multi-tender Checkout session. |
| Success / replay | One posted checkout exists in Test. Reconciliation validates merchant, amount/currency and payment identity, locks records, and posts once. | Historical Test evidence plus fresh local replay tests; no new Stripe transaction performed. |
| Failures / refunds / disputes | Webhook processes only paid checkout.session.completed. Other event types are acknowledged without lifecycle updates. Manual Reverse entry explicitly does not refund a card. | Need processor refund/dispute/failure/expiration records and workflows, plus sandbox acceptance tests. Never substitute ledger reversal for a Stripe refund. |
| Stale balance after payment | SQL returns review when paid amount no longer matches the outstanding balance. Function acknowledges the webhook without exposing review to staff. | Need a visible reconciliation queue/alert and resolution audit trail. A successful charge can otherwise remain absent from the invoice ledger without a staff-facing signal. |
| Environment separation | Test/Live frontend Supabase refs differ. Function reads STRIPE_TEST_* only, requires sk_test_, rejects live-mode checkout responses, and ignores live-mode webhook events. | Code guards are present. Actual Stripe endpoint registrations, current secret values, account/payout status and Live secrets cannot be verified without Stripe access / authorized Live access. No secrets were retrieved. |
| Disabled by shop | No merchant mapping causes server rejection; mapping is private. There is no owner-facing enable/disable switch or enabled/status column. Existing checkout sessions are not revoked by a configuration toggle. | Default unconfigured behavior fails closed; build explicit per-shop controls and a policy for already-issued links. |
| Current pilot UI | Stripe link creation is hardcoded to test-shop-combined.long-shift-test.pages.dev. Active pilot uses test-pilot-offline-candidate.long-shift-test.pages.dev. Function accepts one configured origin, whose deployed value was not inspected. | Current pilot UI cannot expose its Stripe button. Intentionally unchanged during audit; update origin/config together when payment testing resumes. |
| Payment permissions | Test reconciliation RPC is server-only; prepare RPC blocks anon. Existing manual payment RPCs remain executable by anon but enforce shop-role checks internally. Processor prepare uses office role checks without granular invoices.write check. | No anonymous data access demonstrated. Tighten explicit grants and reconcile granular permission policy before promotion. |

## Verification performed

- Read-only deployed Test Edge Function comparison: exact source match, version 8.
- Read-only Test schema/RPC/grant/merchant and checkout-outcome inspection: one merchant mapping, one posted checkout.
- Fresh local tests: shop-payments.mjs, shop-payments-ui.mjs, shop-payment-reload-recovery.mjs, shop-stripe-sandbox.mjs. Includes SQL merchant mismatch, duplicate replay, stale-balance review, overpayment, split payment methods, role/shop isolation, response-loss recovery, signature tampering/expiry, server-derived amount, foreign origin, live-key rejection, and unpaid/unsupported-event boundaries.
- These are local regression checks plus read-only deployed evidence, not a new end-to-end Stripe run or a Live acceptance test.

## Next payment work

1. Verify Live schema and migration order through authorized project access; preserve rollback/recovery and ledger snapshots.
2. Choose/implement Stripe Connect onboarding and connected-account readiness/payout checks, with per-shop disabled-by-default activation.
3. Add refund/dispute/failure lifecycle and visible reconciliation review; define split/partial online payment behavior.
4. Configure separate Test/Live keys, connected accounts, webhook destinations and frontend origins; verify delivery/signatures in each environment without mixing data.
5. Run controlled sandbox success, decline, cancellation/expiry, duplicate/out-of-order delivery, ambiguous responses, stale invoice balance, partial/split payments, refunds, and disputes before enabling any real charges.

References: https://docs.stripe.com/connect/direct-charges.md?platform=web&ui=stripe-hosted ; https://docs.stripe.com/webhooks ; https://docs.stripe.com/testing
