# KrishiHaat — Database Design

> **Version:** 1.2 · **Date:** 2026-12-26
> **Revision (v1.2):** added a unique `{ tranId, status }` payment index so repeated gateway callbacks cannot create duplicate result records; the five-collection constraint is unchanged.
> **Database:** MongoDB (Atlas in production) · **ODM for application data:** Mongoose 9 (TypeScript)
> **Hard constraint:** exactly **five application collections** — `users`, `crops`, `batches`, `orders`, `payments`. No additional application collections.

---

## 1. Collection Map

| # | Collection | Created / updated by | Mongoose model (module) | Purpose |
|---|---|---|---|---|
| 1 | `users` | Better Auth (register / OAuth / profile update); Admin (verify) | `User` — `modules/user/user.model.ts` (read/update helper on the Better Auth collection) | Every account: role, contact info, operator farm name & verification flag |
| 2 | `crops` | Admin (full CRUD) | `Crop` — `modules/crop/crop.model.ts` | Master list of crops that batches are created from |
| 3 | `batches` | Verified Operator (create/update/status) | `Batch` — `modules/batch/batch.model.ts` | One upcoming harvest of one crop with kg capacity and price |
| 4 | `orders` | Buyer (create via API); server (payment & status transitions) | `Order` — `modules/order/order.model.ts` | A buyer's pre-order of N kg from one batch |
| 5 | `payments` | Server payment flow (SSLCommerz) | `Payment` — `modules/payment/payment.model.ts` | Every transaction attempt (VALID / FAILED / CANCELLED) |

### 1.1 Auth-managed collections (not application collections)

Better Auth's MongoDB adapter creates and owns these automatically. They are **not** among the five and are **not** defined with Mongoose models:

| Collection | Owner | Purpose |
|---|---|---|
| `session` | Better Auth core | Active login sessions (session token, userId, expiry, ip/userAgent) |
| `account` | Better Auth core | Credential account (scrypt password hash, `providerId: "credential"`) and Google OAuth account/tokens |
| `verification` | Better Auth core | Short-lived auth verification records |
| `jwks` | Better Auth JWT plugin | Signing key pair (encrypted private key) and public JWK for `GET /api/auth/jwks` |

> **Naming decision (R / `ARCHITECTURE.md §14`):** the adapter is configured with `user: { modelName: "users" }` (not `usePlural: true`) so the auth user model maps to exactly `users`, while the remaining auth collections keep Better Auth's default names `session`, `account`, `verification`, and the JWT plugin's `jwks`. Better Auth maps its logical `id` field to MongoDB `_id` (ObjectId) automatically.

---

## 2. Conventions

- `_id` is MongoDB `ObjectId` for all five collections. Better Auth's `user.id` string is the hex of `users._id`.
- `createdAt` / `updatedAt` are `Date` and system-managed. `users.createdAt/updatedAt` are maintained by Better Auth; the other four use Mongoose `timestamps: true`. The assignment lists `createdAt`; `updatedAt` is added for auditability (not a new collection).
- **Emails** are stored lowercase (Better Auth does this for `users.email`). `batches.operatorEmail`, `orders.buyerEmail`, `orders.operatorEmail`, `payments.buyerEmail`, `payments.operatorEmail` are always written from the authenticated DB user in lowercase, and every ownership query compares against the lowercase email from the token/DB.
- **Money** is stored as BDT `Number` (max 2 decimals). Totals are rounded with `Math.round(x * 100) / 100`.
- **Kg** quantities (`totalKg`, `availableKg`, `minOrderKg`, `quantityKg`) are integers; `pricePerKg`, `deliveryCharge`, `amount`, `totalAmount` are numbers.
- **Dates:** `harvestDate` is stored as the end of the chosen day in Asia/Dhaka (`YYYY-MM-DDT23:59:59.999+06:00`) so ordering closes at the end of harvest day (R1). `updatedAt`/`createdAt` are UTC instants.
- **No soft delete** for application data. No extra collections for logs, reviews, carts, AI chats, or sessions of our own.

---

## 3. Schema — `users`

Owned by Better Auth; extended with `additionalFields`. Mongoose `User` model uses `{ collection: "users", strict: false, timestamps: false }` and is only used for reads, admin verification and aggregation (never to create accounts or passwords).

### 3.1 Core fields (Better Auth)

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Auto (Better Auth `id`) |
| `name` | String | Required |
| `email` | String | Required, unique index, lowercase |
| `emailVerified` | Boolean | Better Auth email verification flag (Google users are verified by Google; email/password sign-ups are not required to verify — R10) |
| `image` | String \| null | Profile photo URL (any image host, e.g., ImgBB / Unsplash) |
| `createdAt`, `updatedAt` | Date | Auto |

### 3.2 Additional fields (`user.additionalFields`)

| Field | Type | Default | Input allowed from client? | Validation | Description |
|---|---|---|---|---|---|
| `role` | String enum `user` \| `operator` \| `admin` | `user` | **Create only** (`input: true`), sanitized; **update rejected** | Create hook: `operator` kept, everything else → `user`. Update: rejected by request hook + DB hook | Account role. Admin can never be self-assigned |
| `phone` | String | null | Yes (create/update) | Optional; BD mobile regex `^(\+880|880|0)1[3-9]\d{8}$` (normalized to `01XXXXXXXXX`) | Contact number |
| `district` | String | null | Yes (create/update) | Optional; must be one of the 64 districts (§8.3) | Buyer location / operator base district |
| `address` | String | null | Yes (create/update) | Optional; trim, max 300 chars | Delivery address (buyers) or farm address (operators) |
| `farmName` | String | null | Yes (create/update) | Required (non-empty, ≤ 80 chars) when `role === "operator"` at registration; set to `null` for non-operators on create | Operator's farm / group name, e.g., "Barind Mango Growers"; edited from the operator profile page |
| `isVerified` | Boolean | `false` | **No** (`input: false`) | Server-owned; Admin verify endpoint only, operators only | Operator verification flag |

**How the fields are protected (verified against Better Auth 1.7.32 source):**
- `input: false` fields are rejected by `/update-user` (`FIELD_NOT_ALLOWED`) and get their `defaultValue` on create.
- `input: true` fields are accepted by **both** create and `/update-user` → `role` would be self-escalatable. Protection: (a) `databaseHooks.user.create.before` sanitizes `role`/`farmName` and forces `isVerified: false`; (b) a `hooks.before` middleware rejects `/update-user` requests whose body contains `role` or `isVerified`; (c) `databaseHooks.user.update.before` rejects any update payload carrying `role` or `isVerified` with `APIError("FORBIDDEN", …)` as defense in depth. Admin verification writes `isVerified` directly through the `User` model (`PATCH /api/admin/users/:id/verify`).
- Google OAuth sign-ups do not map `role`/`farmName` → create hook stores `role: "user"`, `isVerified: false`, `farmName: null`.

### 3.3 Example document

```json
{
  "_id": "675d9f2c1a2b3c4d5e6f7a8b",
  "name": "Barind Mango Growers",
  "email": "barind.mango@krishihaat.test",
  "emailVerified": false,
  "image": "https://i.ibb.co/example/farm.jpg",
  "role": "operator",
  "phone": "01712345678",
  "district": "Rajshahi",
  "address": "Bagha, Rajshahi",
  "farmName": "Barind Mango Growers",
  "isVerified": true,
  "createdAt": "2026-12-01T08:00:00.000Z",
  "updatedAt": "2026-12-10T08:00:00.000Z"
}
```

### 3.4 Indexes

- `email` unique (Better Auth adapter, `user_email_uidx` naming convention).
- Recommended additional indexes (created by Mongoose `User` model init): `{ role: 1 }`, `{ role: 1, isVerified: 1 }`.

---

## 4. Schema — `crops`

| Field | Type | Required | Constraints / default | Description |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | |
| `name` | String | yes | trim, 2–80 chars, **unique (case-insensitive)** | e.g., "Himsagar Mango" |
| `category` | String | yes | enum: `Fruit`, `Vegetable`, `Rice & Grain`, `Fish`, `Honey & Dairy`, `Spice` | Crop category |
| `image` | String | yes | valid `http(s)` URL, max 500 | Crop image URL |
| `season` | String | yes | trim, max 80 | e.g., "May to July" |
| `description` | String | yes | trim, max 500 | Short description |
| `isActive` | Boolean | no | default `true` | Inactive crops cannot be used for new batches |
| `createdAt`, `updatedAt` | Date | auto | timestamps | |

**Indexes:** `{ name: 1 }` unique with collation `{ locale: "en", strength: 2 }` (case-insensitive uniqueness; service also checks trimmed name on create/update to return a friendly 409); `{ category: 1, isActive: 1 }`.

**Rules:** delete blocked if `Batch.exists({ cropId: id })` (any status) → `409` ("Crop is used by N batch(es). Deactivate it instead."). Deactivation never affects existing batches. Crop edits do not rewrite copies stored on batches (R5).

---

## 5. Schema — `batches`

| Field | Type | Required | Constraints / default | Description |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | |
| `cropId` | ObjectId | yes | ref `crops`, indexed; crop must exist and be `isActive: true` when set | Source crop |
| `cropName` | String | yes | copied from crop | e.g., "Himsagar Mango" |
| `category` | String | yes | copied from crop, enum of 6 categories | Used for filtering |
| `title` | String | yes | trim, 4–120 chars | e.g., "Rajshahi Himsagar Mango, early harvest" |
| `description` | String | yes | trim, 10–2000 chars | Farm, quality, packing details |
| `image` | String | yes | valid `http(s)` URL, max 500 | Batch image URL |
| `district` | String | yes | one of the 64 districts | Where it is grown |
| `harvestDate` | Date | yes | end-of-day Asia/Dhaka instant; must be a future date on create/edit | Orders close when this instant passes |
| `totalKg` | Number | yes | integer, > 0, ≤ 1,000,000 | Total kg offered |
| `availableKg` | Number | yes | integer, `0 <= availableKg <= totalKg`; starts equal to `totalKg` | Goes down only after validated payments |
| `pricePerKg` | Number | yes | > 0, ≤ 1,000,000, ≤ 2 decimals | BDT per kg |
| `minOrderKg` | Number | yes | integer, > 0, `<= totalKg` | Smallest order allowed |
| `deliveryCharge` | Number | yes | ≥ 0, ≤ 100,000, ≤ 2 decimals (R4) | Flat delivery charge per order in BDT |
| `status` | String | no | enum `open`, `dispatched`, `delivered`, `cancelled`; default `open` | Batch lifecycle |
| `operatorEmail` | String | yes | lowercase email, indexed; from token/DB user — never from client | Owning operator |
| `operatorName` | String | yes | copied from operator user at create | Display name |
| `farmName` | String | yes | copied from operator user at create | Farm / group name |
| `createdAt`, `updatedAt` | Date | auto | timestamps | |

**Derived (never stored):** `soldKg = totalKg − availableKg`; `soldOut = availableKg === 0`; `orderable = status === 'open' && harvestDate > now && availableKg > 0`.

**Validation invariants:** `availableKg <= totalKg`; `minOrderKg <= totalKg`; enum checks; integer checks for kg fields; `operatorEmail` and `status` are never accepted from client input.

**Writes are atomic where it matters:**
- Create: `status: 'open'`, `availableKg = totalKg` (single insert).
- Stock decrement on payment: `findOneAndUpdate({ _id, status: 'open', availableKg: { $gte: quantityKg } }, { $inc: { availableKg: -quantityKg } })`.
- Edit `totalKg`: `findOneAndUpdate({ _id, operatorEmail, status: 'open', ...(delta < 0 ? { availableKg: { $gte: -delta } } : {}) }, { $set: { ...fields }, $inc: { totalKg: delta, availableKg: delta } })` so `soldKg` is invariant and races with payments cannot corrupt counts.
- Status transition: `findOneAndUpdate({ _id, operatorEmail, status: expectedFrom }, { $set: { status: to } })`; `null` → `409`.

**Indexes**
| Index | Purpose |
|---|---|
| `{ status: 1, createdAt: -1 }` | Home "6 latest open" (`inStock` filter on `availableKg`) |
| `{ status: 1, harvestDate: 1 }` | Default harvest sort, status filters |
| `{ status: 1, category: 1, district: 1, pricePerKg: 1 }` | Challenge 1 filters/sorts |
| `{ operatorEmail: 1, createdAt: -1 }` | Operator "My Batches" |
| `{ cropId: 1 }` | Crop delete guard / usage counts |
| `{ status: 1, availableKg: -1 }` | Open in-stock queries |

Search (`search=…`) runs server-side as an escaped, case-insensitive regex over `title` **or** `cropName`; on this dataset size a collection scan is acceptable (documented trade-off — no extra search collection allowed).

---

## 6. Schema — `orders`

| Field | Type | Required | Constraints / default | Description |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | |
| `batchId` | ObjectId | yes | ref `batches`, indexed | Ordered batch |
| `batchTitle` | String | yes | snapshot | Copied from batch |
| `cropName` | String | yes | snapshot | Copied from batch |
| `image` | String | yes | snapshot | Copied from batch |
| `harvestDate` | Date | yes | snapshot | Copied from batch |
| `operatorEmail` | String | yes | lowercase, indexed | Snapshot from batch |
| `farmName` | String | yes | snapshot | Copied from batch |
| `buyerName` | String | yes | from logged-in DB user | |
| `buyerEmail` | String | yes | lowercase, **from token/DB user, never from body**, indexed | |
| `buyerPhone` | String | yes | BD mobile regex, normalized | From order form |
| `deliveryAddress` | String | yes | trim, 5–300 chars | From order form |
| `deliveryDistrict` | String | yes | one of 64 districts | From order form |
| `quantityKg` | Number | yes | integer, `>= batch.minOrderKg`, `<= availableKg` at creation | Kg ordered |
| `pricePerKg` | Number | yes | snapshot at order time | |
| `deliveryCharge` | Number | yes | snapshot at order time | |
| `totalAmount` | Number | yes | server-only: `round2(quantityKg × pricePerKg + deliveryCharge)` | Never accepted from client |
| `status` | String | no | enum `pending`, `confirmed`, `dispatched`, `delivered`, `failed`, `cancelled`; default `pending` | Order lifecycle |
| `paymentStatus` | String | no | enum `unpaid`, `paid`, `refund_pending`; default `unpaid` | |
| `tranId` | String | yes | **unique**, e.g. `KH-M9X2K1-4F9A2C` (≤ 30 chars) | Transaction ID sent to SSLCommerz |
| `createdAt`, `updatedAt` | Date | auto | timestamps | |

> The assignment table lists `batchTitle, cropName, image, harvestDate` together as "Mixed"; here each has its proper scalar type (3 strings + 1 date).

**Indexes**
| Index | Purpose |
|---|---|
| `{ tranId: 1 }` unique | Callback lookup, uniqueness |
| `{ buyerEmail: 1, createdAt: -1 }` | "My Orders" + user stats |
| `{ batchId: 1, status: 1 }` | Batch orders page, cascade updates |
| `{ operatorEmail: 1, paymentStatus: 1 }` | Operator stats / batch summary |
| `{ status: 1, createdAt: -1 }` | Admin/operator status filters |

**Status transition guards (service layer):** only these writes are allowed:
- `pending/unpaid` → `confirmed/paid` **iff** the payment was validated and stock was atomically acquired.
- any non-paid order → `cancelled/refund_pending` when a VALID payment could not acquire stock.
- `pending` → `failed/unpaid` on fail/cancel callback or init failure.
- `confirmed` → `dispatched` → `delivered` via batch status cascade (`updateMany`).
- `confirmed/paid` → `cancelled/refund_pending` on batch cancel cascade; `pending/unpaid` → `cancelled/unpaid` on batch cancel cascade.
- A VALID payment for an order that is not yet `paid` always runs finalisation (handles late success after a fail callback or batch cancel).

---

## 7. Schema — `payments`

| Field | Type | Required | Constraints / default | Description |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | |
| `orderId` | ObjectId | yes | ref `orders`, indexed | Paid order |
| `batchId` | ObjectId | yes | ref `batches`, indexed | Its batch |
| `tranId` | String | yes | matches `orders.tranId`, indexed | Same as order's `tranId` |
| `valId` | String | no* | required for `VALID`; empty string / omitted for FAILED/CANCELLED | SSLCommerz validation ID |
| `amount` | Number | yes | equals `order.totalAmount` for VALID; order snapshot amount for failed attempts | BDT |
| `currency` | String | no | default `BDT` | |
| `status` | String | yes | enum `VALID`, `FAILED`, `CANCELLED` | Transaction result |
| `cardType` | String | yes | e.g., `bKash`, `VISA`, `Nagad`, `Rocket`, `DBBL`; `N/A` if gateway gave none | Payment method from SSLCommerz (`card_type` / `card_brand`) |
| `buyerEmail` | String | yes | lowercase, indexed | Snapshot for history |
| `operatorEmail` | String | yes | lowercase, indexed | Snapshot for history & analytics |
| `cropName` | String | yes | snapshot | For transactions table/analytics |
| `createdAt`, `updatedAt` | Date | auto | timestamps | |

**Indexes**
| Index | Purpose |
|---|---|
| `{ tranId: 1 }` **unique, partial** (`partialFilterExpression: { status: "VALID" }`) | Atomic idempotency claim — at most one VALID payment per `tranId`; duplicate callbacks hit E11000 and never decrement stock twice |
| `{ tranId: 1, status: 1 }` unique | Prevents duplicate records for the same transaction result while allowing one FAILED/CANCELLED attempt record alongside a later VALID payment |
| `{ buyerEmail: 1, createdAt: -1 }` | Buyer payment history |
| `{ operatorEmail: 1, status: 1 }` | Operator revenue (VALID sum) |
| `{ status: 1, createdAt: -1 }` | Admin transactions filter |
| `{ orderId: 1 }`, `{ batchId: 1 }` | Lookups / analytics joins |
| `{ valId: 1 }` | Validation lookup / audit |

One order normally has one payment record; a FAILED/CANCELLED record may exist alongside a later VALID one for the same `tranId` (failed try, then valid). The partial unique index claims VALID payments, and the compound unique index makes repeated callbacks for the same result idempotent.

---

## 8. Enumerations & Constants

### 8.1 Enums

```
ROLES            = user | operator | admin
CROP_CATEGORIES  = Fruit | Vegetable | Rice & Grain | Fish | Honey & Dairy | Spice
BATCH_STATUS     = open | dispatched | delivered | cancelled
ORDER_STATUS     = pending | confirmed | dispatched | delivered | failed | cancelled
PAYMENT_STATUS   = unpaid | paid | refund_pending            (orders.paymentStatus)
PAYMENT_RESULT   = VALID | FAILED | CANCELLED                (payments.status)
```

### 8.2 District normalization
`Rangpur` (division) is not in the district list; `Dinajpur`, `Rangpur` (district), etc. are. Names are stored in canonical English spelling (e.g., `Chattogram`, `Cumilla`, `Jashore`, `Bogura`, `Chapainawabganj`, `Cox's Bazar`).

### 8.3 The 64 districts (canonical list, alphabetical)

**Barishal (6):** Barguna, Barishal, Bhola, Jhalokati, Patuakhali, Pirojpur
**Chattogram (11):** Bandarban, Brahmanbaria, Chandpur, Chattogram, Cox's Bazar, Cumilla, Feni, Khagrachhari, Lakshmipur, Noakhali, Rangamati
**Dhaka (13):** Dhaka, Faridpur, Gazipur, Gopalganj, Kishoreganj, Madaripur, Manikganj, Munshiganj, Narayanganj, Narsingdi, Rajbari, Shariatpur, Tangail
**Khulna (10):** Bagerhat, Chuadanga, Jashore, Jhenaidah, Khulna, Kushtia, Magura, Meherpur, Narail, Satkhira
**Mymensingh (4):** Jamalpur, Mymensingh, Netrokona, Sherpur
**Rajshahi (8):** Bogura, Chapainawabganj, Joypurhat, Naogaon, Natore, Pabna, Rajshahi, Sirajganj
**Rangpur (8):** Dinajpur, Gaibandha, Kurigram, Lalmonirhat, Nilphamari, Panchagarh, Rangpur, Thakurgaon
**Sylhet (4):** Habiganj, Moulvibazar, Sunamganj, Sylhet
**Total: 64** — kept as a single constant in `krishihaat-server/src/lib/districts.ts` and `krishihaat-client/src/lib/districts.ts` (identical list; shared constants such as roles/categories/statuses live separately in each app's `src/lib/constants.ts`).

---

## 9. Relationships & Access Paths

```
users (operator) 1 ──── * batches        via batches.operatorEmail
users (buyer)    1 ──── * orders         via orders.buyerEmail
users (buyer)    1 ──── * payments       via payments.buyerEmail
crops            1 ──── * batches        via batches.cropId
batches          1 ──── * orders         via orders.batchId
batches          1 ──── * payments       via payments.batchId
orders           1 ──── * payments       via payments.orderId / tranId
```

```mermaid
erDiagram
  USERS ||--o{ BATCHES : "operatorEmail"
  USERS ||--o{ ORDERS : "buyerEmail"
  CROPS ||--o{ BATCHES : "cropId"
  BATCHES ||--o{ ORDERS : "batchId"
  ORDERS ||--o{ PAYMENTS : "orderId"
  BATCHES ||--o{ PAYMENTS : "batchId"
```

### 9.1 Why denormalized snapshots exist
Orders and payments copy batch/crop/operator/user fields so that history is immutable: price edits, crop renames, farm name changes, and even batch deletion never alter what the buyer agreed to or what analytics show. `operatorEmail`/`buyerEmail` are the stable ownership keys mandated by Challenge 2 (always derived from the token, never from client input). All analytics read from `payments` (revenue), `orders` (kg/status), `batches`, and `users`.

---

## 10. Seed Data Plan (`krishihaat-server/src/seed/seed.ts`, `npm run seed`)

Idempotent (upsert by natural key: crop name, user email, batch title, order tranId) and re-runnable; `npm run seed -- --reset` clears the five application collections + auth collections first. Accounts are created through Better Auth's server API (`auth.api.signUpEmail`) so password hashing/account records are real, then patched through Mongoose for `role`, `isVerified`, `farmName`, `image`, etc. Seed script prints credentials and is safe to run against the production DB.

| Entity | Minimum | Plan |
|---|---|---|
| Crops | 8 | 8 across all 6 categories: Himsagar Mango (Fruit), Bombai Lychee (Fruit), Sylhet Pineapple (Fruit), Bogura New Potato (Vegetable), Chinigura Aromatic Rice (Rice & Grain), Padma Rui Fish (Fish), Sundarbans Mustard Honey (Honey & Dairy), Bogura Dry Chilli (Spice). One extra inactive crop to demo deactivate (optional). |
| Users | — | 1 admin (`admin@krishihaat.test`), 2 verified operators (`barind.mango@krishihaat.test`, `haor.fresh@krishihaat.test`), 1 unverified operator (`sylhet.hills@krishihaat.test`) to demo the banner/verify flow, 3 buyers (`rahim@krishihaat.test`, `karim@krishihaat.test`, `nusrat@krishihaat.test`). All passwords documented in README. |
| Batches | 12 | 5 open with stock (future harvest dates 7–45 days out; 6th "latest" in-stock candidate), 2 sold out (`availableKg: 0`, status `open`, future harvest date), 2 dispatched (past harvest date), 2 delivered, 1 cancelled. At least one open batch with harvest date within 3 days. |
| Orders | ~15 | Mix: confirmed (paid), dispatched, delivered, cancelled/refund_pending, pending/unpaid, failed/unpaid across buyers and batches. `availableKg = totalKg − Σ quantityKg` of paid (confirmed/dispatched/delivered) orders for every batch. |
| Payments | ~12 | VALID for each paid order (bKash, Nagad, Rocket, VISA, Mastercard), 1 FAILED, 1 CANCELLED, spread across 4–6 recent months so the Admin revenue-by-category chart looks populated. |

Image URLs use stable, license-friendly stock images (e.g., Unsplash) via `images.unsplash.com` links stored as plain URLs (no upload service).

---

## 11. Index & Initialization Strategy

- `krishihaat-server/src/config/db.ts` connects Mongoose (`mongoose.connect(MONGODB_URI)`); `krishihaat-server/src/config/mongo-client.ts` owns the shared native `MongoClient` passed to Better Auth (`mongodbAdapter(client.db(), { client })`). Model files define indexes. On boot (after both connections are open) and in the seed script call `Promise.all([Crop.init(), Batch.init(), Order.init(), Payment.init(), User.init()])` so indexes exist before traffic; `autoIndex` can be disabled in production after the first successful deploy. See `ARCHITECTURE.md §8.1`.
- Better Auth's adapter builds its own indexes (e.g., unique `users.email`) when the auth instance initializes.
- Unique-violation errors (`code 11000`) are translated centrally: crop name → `409 "Crop name already exists"`; `orders.tranId` → regenerate tranId (retry once); `VALID` payment `tranId` → idempotent duplicate callback path (see `ARCHITECTURE.md §9.4`).

---

## 12. Data Integrity Summary (server-enforced)

1. Server-only fields never read from request bodies: `role` (on update), `isVerified`, `operatorEmail`, `operatorName`, `farmName` (batches/orders), `buyerEmail`, `buyerName`, `totalAmount`, `pricePerKg`/`deliveryCharge` (orders), `availableKg`, `status` (except validated status-transition endpoint), `valId`, payment `status`.
2. All numeric and enum values validated with Zod before Mongoose; unknown keys stripped.
3. `availableKg` only changes through the two atomic update patterns in §5.
4. Cross-document cascades (batch status → orders) are claimed by a conditional batch update first, then applied with `updateMany`; the cascade is idempotent and can be safely retried if the process crashes between writes (a small reconciliation on the next status read is not required for MVP).
5. No multi-document transaction is required for correctness of stock/payment handling (single-document atomicity + unique partial index). Better Auth uses MongoDB transactions when running against Atlas and `client` is passed to the adapter.
