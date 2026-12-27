# KrishiHaat Production-Readiness Compliance

**Assessment date:** 2026-12-27
**Scope:** Local code, automated tests, seed behavior, documentation, and deployment preparation.
**Status meanings:** **PASS** = verified with evidence; **FAIL** = known requirement is not currently fulfilled; **NOT TESTED** = no reliable evidence was obtained.

## 1. Integration audit

| Requirement | Status | Evidence / limitation |
|---|---|---|
| Frontend/backend contracts and API routes | **PASS** | Client/server typechecks and builds pass; API contracts are documented in [API_SPEC.md](./API_SPEC.md). |
| Authentication and role authorization | **PASS** | MongoDB-backed Better Auth/JWT tests cover token validation, database-derived identity/current role, and role access. |
| CORS allow/deny behavior | **PASS** | API integration tests cover allowed and untrusted preflight origins. |
| Payment callback idempotency and inventory safety | **PASS** | MongoDB-backed callback tests pass; successful payment finalization is transactional and uses conditional stock deduction. |
| Buyer-facing payment-result messages | **NOT TESTED** | The success page now fetches the authenticated buyer-scoped order before displaying a result. Its new authenticated rendering has not passed a browser test. |
| Live Google OAuth and Gemini provider calls | **NOT TESTED** | Requires authorized provider credentials and configured origins. |

## 2. Seed data

| Requirement | Status | Evidence / limitation |
|---|---|---|
| Idempotent seed with at least 8 crops, 2 verified operators, and 10 batches | **PASS** | Seed ran twice against a disposable local database; verified stable counts of 8 crops, 2 verified operators, and 11 batches. The temporary database was dropped afterward. |
| Batch states and order/payment examples | **PASS** | Seed provides open, sold-out, dispatched, delivered, and cancelled batches plus paid, failed, cancelled, and refund-pending histories. |
| Safe payment fixtures | **PASS** | Seed rows carry `isTestFixture`; no SSLCommerz calls are made; fixtures cannot be finalized by callbacks and are excluded from financial totals. |
| Admin, verified operator, and buyer account setup | **PASS — mechanism** | Four distinct account emails/passwords are validated from `SEED_*` environment variables; passwords are not stored in code or printed. |
| Currently usable submission accounts and public credentials | **FAIL** | The disposable seed database was deleted. No persistent deployment accounts or securely distributed test credentials are available. |

## 3. Testing

| Requirement | Status | Evidence / limitation |
|---|---|---|
| Server TypeScript check, build, and lint | **PASS** | All three commands passed. |
| Client TypeScript check, build, and lint | **PASS** | All three commands passed after payment-result changes. |
| API, authentication, payment, and challenge tests | **PASS** | Full MongoDB-backed server test run: 36 passed, 0 failed, 0 skipped. The tests inject a fake gateway and do not contact SSLCommerz. |
| Responsive browser check | **PASS — limited** | Production client `/about` loaded directly and after reload at 390×844 and 1440×900; no horizontal overflow. |
| Full responsive browser coverage across routes and authenticated roles | **NOT TESTED** | Requires a running configured API and valid test sessions; the available browser session was unauthenticated. |
| Genuine SSLCommerz sandbox journey and real Gemini requests | **NOT TESTED** | No provider credentials or real provider calls were used. |

## 4. Deployment

| Requirement | Status | Evidence / limitation |
|---|---|---|
| Frontend deployed to Vercel | **FAIL** | Not deployed; no Vercel project/domain access or assigned live URL. |
| Backend deployed to a Node.js host | **FAIL** | Not deployed; no Render service or public API URL. A root [render.yaml](./render.yaml) blueprint is prepared but not applied. |
| Production database on MongoDB Atlas | **FAIL** | No Atlas cluster or production connection is configured. |
| Production environment variables, trusted origins, CORS, OAuth, and sandbox callback URLs | **NOT TESTED** | Requires authorized provider settings and final domains. |
| Production health, callback, direct-navigation, and reload verification | **NOT TESTED** | No deployed environment exists to exercise. |
| Live URL and two repository links for submission | **FAIL** | No live URL. The client and server are folders in the single repository [ceetahSG/KrishiHaat](https://github.com/ceetahSG/KrishiHaat), not two independent GitHub repositories. |

## 5. Documentation and submission

| Requirement | Status | Evidence / limitation |
|---|---|---|
| Client README | **PASS** | [krishihaat-client/README.md](./krishihaat-client/README.md) covers purpose, features, stack, setup, environment, commands, API/payment behavior, and deployment instructions. |
| Server README | **PASS** | [krishihaat-server/README.md](./krishihaat-server/README.md) covers purpose, features, stack, setup, environment, API, seed, tests, payments, and deployment instructions. |
| API/environment documentation accuracy | **PASS** | [API_SPEC.md](./API_SPEC.md) and [ENVIRONMENT.md](./ENVIRONMENT.md) distinguish local verification from unconfigured production deployment. |
| Final admin/operator/buyer credentials and live URL | **FAIL** | No persistent accounts or deployed URL are available. Credentials must be generated and shared securely after an authorized deployment; passwords must not be committed to documentation. |
| Challenge verification report | **PASS** | See [CHALLENGE_VERIFICATION_REPORT.md](./CHALLENGE_VERIFICATION_REPORT.md). |

## 6. Remaining blockers

1. Provide authorized Vercel, Render, and MongoDB Atlas access, or deploy through owner-controlled accounts.
2. Assign HTTPS frontend/API domains and configure Better Auth trusted origins, Express CORS, Google OAuth, and SSLCommerz sandbox callbacks.
3. Generate test-only accounts with secure `SEED_*` environment variables, seed the intended non-production database, then distribute those credentials through a secure channel.
4. Run authenticated browser journeys, responsive route/reload checks, and sandbox-only payment callbacks on the deployed environment.

No deployment, live provider transaction, or production test-account credentials are claimed in this report.
