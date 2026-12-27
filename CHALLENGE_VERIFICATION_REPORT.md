# KrishiHaat Challenge Verification Report

Verified on 2026-12-27.

## Challenge 1 — Server-side search, filter, and sort: PASS

- `GET /api/batches` builds a MongoDB filter for escaped, case-insensitive title/crop-name search, category, and district. Sorting is selected from a fixed whitelist and applied with MongoDB `.sort()`.
- The Mongo-backed API test creates 12 batches through HTTP and verifies title search, crop-name search, category and district filters, plus ascending price, descending price, and ascending harvest-date order.
- A live API request for `search=Himsagar&category=Fruit&district=Rajshahi&sort=price-asc` returned HTTP 200 with matching results.
- Browser verification loaded filter values from URL parameters, changed search/sort, and reloaded with those parameters intact. Search changes removed the old `page` parameter.

## Challenge 2 — JWT and role middleware: PASS

- Protected routes verify Better Auth EdDSA JWTs against its JWKS, issuer, audience, and expiry. The server resolves the user from verified token identity and reloads the role from MongoDB; request-body and token role values do not grant authority.
- The Better Auth integration test obtains an issued token, sends it as `Authorization: Bearer ...` to `GET /api/users/me` (HTTP 200), then verifies the same buyer receives HTTP 403 from `/api/admin/batches`.
- Middleware tests verify missing, malformed, invalid, expired, and mismatched tokens return HTTP 401; valid tokens with the wrong role return HTTP 403.
- Live unauthenticated and malformed-bearer requests to protected endpoints returned HTTP 401.

## Challenge 3 — Server-side pagination: PASS

- The MongoDB list query applies `.skip()` and `.limit()` and returns `batches`, `total`, `page`, `limit`, and `totalPages`. The default limit is nine.
- The 12-batch API test verifies the default nine-item first page, the remaining three items on page two, metadata, and a requested custom limit/page.
- Browser verification confirmed pagination/filter state is URL-backed and restored after reload. Search/sort updates reset the page parameter.

## Challenge 4 — No overselling: NOT TESTED end-to-end

The inventory/payment behavior passes its automated API assertions, but the
full challenge also requires verified buyer-facing messaging. That UI was
changed after the earlier mocked-browser check to trust the authenticated
order record, and a passing authenticated browser test has not yet been
obtained for the new implementation.

- Payment finalization uses a conditional MongoDB update requiring an open batch and `availableKg >= quantityKg`, then decrements with `$inc`.
- The payment integration test synchronizes two valid concurrent purchases competing for insufficient stock. It verifies one order is confirmed, the other is `cancelled/refund_pending`, inventory remains non-negative, and both VALID payment records are retained.
- Duplicate success callbacks are tested; the VALID payment is unique and stock is deducted only once.
- The client now fetches the buyer-scoped order and renders paid, refund-pending, processing, unknown, and demo-fixture states from persisted order data. Build and type checks pass; buyer-facing rendering still needs authenticated browser verification.

## Executed checks

- `AUTH_TEST_MONGODB_URI='mongodb://127.0.0.1:27017/?serverSelectionTimeoutMS=5000' npm --prefix krishihaat-server test` — 36 passed, 0 failed, 0 skipped. Integration tests use randomized temporary databases and drop them afterward.
- `npm --prefix krishihaat-server run typecheck` — passed.
- `npm --prefix krishihaat-server run lint` — passed.
- `npm --prefix krishihaat-client run typecheck` — passed.
- `npm --prefix krishihaat-client run lint` — passed.
- `npm --prefix krishihaat-client run build` — passed.
- Live read-only API smoke checks: health 200; filtered batch listing and page-two request 200; invalid sort 400; missing/invalid JWT 401.

The local browser preview origin (`127.0.0.1:3010`) is not allow-listed by the running API's CORS configuration, so its catalogue fetches were blocked. API behavior was independently exercised by the Mongo-backed HTTP integration tests and direct local API requests. No values from `krishihaat-server/.env` were read or included.
