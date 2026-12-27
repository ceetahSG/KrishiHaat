import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer, type Server } from "node:http";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import express from "express";
import mongoose, { Types } from "mongoose";
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
} from "jose";
import type { CropCategory, Role } from "../src/lib/constants.js";
import { createErrorHandler, notFoundHandler } from "../src/middlewares/error-handler.js";
import { Batch } from "../src/modules/batch/batch.model.js";
import { Crop } from "../src/modules/crop/crop.model.js";
import { Order } from "../src/modules/order/order.model.js";
import { Payment } from "../src/modules/payment/payment.model.js";
import { User } from "../src/modules/user/user.model.js";
import { createApiRouter } from "../src/routes/index.js";

const mongoUri = process.env.AUTH_TEST_MONGODB_URI;
const KEY_ID = "crop-batch-api-test-key";

interface TestIdentity {
  id: string;
  email: string;
  role: Role;
}

async function listen(app: express.Express): Promise<Server> {
  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server;
}

async function close(server: Server): Promise<void> {
  server.closeAllConnections();
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

function futureDate(days = 7): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

test(
  "crop and batch API enforces role access, ownership, validation, and status cascades",
  { skip: !mongoUri ? "Set AUTH_TEST_MONGODB_URI to run crop/batch API tests" : false },
  async (t) => {
    assert.ok(mongoUri);
    const databaseName = `krishihaat_crop_batch_test_${randomUUID().replaceAll("-", "")}`;
    let connected = false;
    let server: Server | undefined;

    try {
      await mongoose.connect(mongoUri, { dbName: databaseName });
      connected = true;
      await Promise.all([
        User.init(),
        Crop.init(),
        Batch.init(),
        Order.init(),
        Payment.init(),
      ]);

      const [adminRecord, operatorARecord, operatorBRecord, unverifiedRecord, buyerRecord] =
        await Promise.all([
          User.create({
            name: "Test Admin",
            email: "admin-crop-batch@example.test",
            role: "admin",
          }),
          User.create({
            name: "Operator A",
            email: "operator-a-crop-batch@example.test",
            role: "operator",
            isVerified: true,
            farmName: "A Farm",
          }),
          User.create({
            name: "Operator B",
            email: "operator-b-crop-batch@example.test",
            role: "operator",
            isVerified: true,
            farmName: "B Farm",
          }),
          User.create({
            name: "Unverified Operator",
            email: "unverified-crop-batch@example.test",
            role: "operator",
            isVerified: false,
            farmName: "Unverified Farm",
          }),
          User.create({
            name: "Test Buyer",
            email: "buyer-crop-batch@example.test",
            role: "user",
          }),
        ]);

      const identities: Record<string, TestIdentity> = {
        admin: {
          id: adminRecord._id.toString(),
          email: adminRecord.email,
          role: "admin",
        },
        operatorA: {
          id: operatorARecord._id.toString(),
          email: operatorARecord.email,
          role: "operator",
        },
        operatorB: {
          id: operatorBRecord._id.toString(),
          email: operatorBRecord.email,
          role: "operator",
        },
        unverified: {
          id: unverifiedRecord._id.toString(),
          email: unverifiedRecord.email,
          role: "operator",
        },
        buyer: {
          id: buyerRecord._id.toString(),
          email: buyerRecord.email,
          role: "user",
        },
      };

      const { privateKey, publicKey } = await generateKeyPair("EdDSA");
      const jwk = await exportJWK(publicKey);
      const issuer = "https://crop-batch-auth.example.test";
      const app = express();
      app.use(express.json());
      app.use(
        "/api",
        createApiRouter(
          {
            BETTER_AUTH_URL: issuer,
            CLIENT_URL: "https://client.example.test",
            SERVER_URL: issuer,
            SSLCOMMERZ_STORE_ID: "test-store-id",
            SSLCOMMERZ_STORE_PASSWD: "test-store-password",
            SSLCOMMERZ_IS_SANDBOX: true,
            GEMINI_API_KEY: "test-gemini-key",
            GEMINI_MODEL: "gemini-4-neon",
          },
          {
            auth: {
              jwks: createLocalJWKSet({
                keys: [{ ...jwk, kid: KEY_ID, alg: "EdDSA", use: "sig" }],
              }),
            },
          },
        ),
      );
      app.use(notFoundHandler);
      app.use(createErrorHandler());
      server = await listen(app);
      const address = server.address();
      assert.ok(address && typeof address !== "string");
      const baseUrl = `http://127.0.0.1:${address.port}/api`;

      async function tokenFor(identity: TestIdentity): Promise<string> {
        return new SignJWT({
          email: identity.email,
          role: identity.role,
        })
          .setProtectedHeader({ alg: "EdDSA", kid: KEY_ID })
          .setIssuer(issuer)
          .setAudience(issuer)
          .setSubject(identity.id)
          .setExpirationTime("5m")
          .sign(privateKey);
      }

      async function request(
        path: string,
        options: {
          identity?: TestIdentity;
          method?: string;
          body?: Record<string, unknown>;
        } = {},
      ): Promise<Response> {
        const headers: Record<string, string> = {};
        if (options.identity) {
          headers.authorization = `Bearer ${await tokenFor(options.identity)}`;
        }
        if (options.body) {
          headers["content-type"] = "application/json";
        }
        return fetch(`${baseUrl}${path}`, {
          method: options.method ?? (options.body ? "POST" : "GET"),
          headers,
          ...(options.body ? { body: JSON.stringify(options.body) } : {}),
        });
      }

      async function createCrop(
        name: string,
        options: {
          category?: CropCategory;
          isActive?: boolean;
          identity?: TestIdentity;
        } = {},
      ): Promise<{ _id: string; name: string; category: string; isActive: boolean }> {
        const response = await request("/crops", {
          identity: options.identity ?? identities.admin,
          body: {
            name,
            category: options.category ?? "Fruit",
            image: "https://images.example.test/crop.jpg",
            season: "May to July",
            description: "A locally grown seasonal crop.",
            ...(options.isActive === undefined ? {} : { isActive: options.isActive }),
          },
        });
        assert.equal(response.status, 201);
        const result = (await response.json()) as {
          crop: { _id: string; name: string; category: string; isActive: boolean };
        };
        return result.crop;
      }

      const crop = await createCrop("Himsagar Mango");
      const alternateCrop = await createCrop("Bombai Lychee");
      const inactiveCrop = await createCrop("Inactive Jackfruit", { isActive: false });

      await t.test("crop routes enforce admin access, case-insensitive uniqueness, and active listing", async () => {
        const forbidden = await request("/crops", {
          identity: identities.operatorA,
          body: {
            name: "Unauthorized Crop",
            category: "Fruit",
            image: "https://images.example.test/crop.jpg",
            season: "May to July",
            description: "A locally grown seasonal crop.",
          },
        });
        assert.equal(forbidden.status, 403);

        const duplicate = await request("/crops", {
          identity: identities.admin,
          body: {
            name: "himsagar mango",
            category: "Fruit",
            image: "https://images.example.test/crop.jpg",
            season: "May to July",
            description: "A locally grown seasonal crop.",
          },
        });
        assert.equal(duplicate.status, 409);

        const publicList = await request("/crops");
        assert.equal(publicList.status, 200);
        const publicCrops = ((await publicList.json()) as {
          crops: Array<{ _id: string; name: string; isActive: boolean }>;
        }).crops;
        assert.deepEqual(
          publicCrops.map(({ name }) => name),
          ["Bombai Lychee", "Himsagar Mango"],
        );
        assert.ok(publicCrops.every((item) => item.isActive));

        const updated = await request(`/crops/${alternateCrop._id}`, {
          identity: identities.admin,
          method: "PATCH",
          body: { isActive: false, name: "Updated Lychee" },
        });
        assert.equal(updated.status, 200);
        const publicAfterDeactivate = ((await (await request("/crops")).json()) as {
          crops: Array<{ _id: string }>;
        }).crops;
        assert.ok(!publicAfterDeactivate.some((item) => item._id === alternateCrop._id));

        const adminCrops = await request("/admin/crops", { identity: identities.admin });
        assert.equal(adminCrops.status, 200);
        assert.ok(
          ((await adminCrops.json()) as { crops: unknown[] }).crops.length >= 3,
        );
      });

      const batchBody = {
        cropId: crop._id,
        title: "Rajshahi Himsagar Mango",
        description: "Hand-picked mangoes from a family orchard.",
        image: "https://images.example.test/batch.jpg",
        district: "Rajshahi",
        harvestDate: futureDate(),
        totalKg: 10,
        pricePerKg: 120,
        minOrderKg: 2,
        deliveryCharge: 30,
      };
      const createResponse = await request("/batches", {
        identity: identities.operatorA,
        body: {
          ...batchBody,
          availableKg: 1,
          status: "delivered",
          operatorEmail: identities.operatorB.email,
          operatorName: "Forged Operator",
          farmName: "Forged Farm",
        },
      });
      assert.equal(createResponse.status, 201);
      const createdBatch = (await createResponse.json() as {
        batch: {
          _id: string;
          operatorEmail?: string;
          operatorName: string;
          farmName: string;
          status: string;
          totalKg: number;
          availableKg: number;
        };
      }).batch;

      await t.test("verified operator creates server-owned, open batches with full initial stock", async () => {
        assert.equal(createdBatch.operatorEmail, identities.operatorA.email);
        assert.equal(createdBatch.operatorName, "Operator A");
        assert.equal(createdBatch.farmName, "A Farm");
        assert.equal(createdBatch.status, "open");
        assert.equal(createdBatch.availableKg, createdBatch.totalKg);

        const unverified = await request("/batches", {
          identity: identities.unverified,
          body: batchBody,
        });
        assert.equal(unverified.status, 403);

        const inactiveCropBatch = await request("/batches", {
          identity: identities.operatorA,
          body: { ...batchBody, cropId: inactiveCrop._id },
        });
        assert.equal(inactiveCropBatch.status, 409);

        const invalidDate = await request("/batches", {
          identity: identities.operatorA,
          body: { ...batchBody, harvestDate: "2027-02-31" },
        });
        assert.equal(invalidDate.status, 400);
        const invalidQuantity = await request("/batches", {
          identity: identities.operatorA,
          body: { ...batchBody, totalKg: -1 },
        });
        assert.equal(invalidQuantity.status, 400);
      });

      await t.test("public batch listing hides operator email and applies safe filters", async () => {
        const listing = await request("/batches?search=Himsagar&inStock=true");
        assert.equal(listing.status, 200);
        const result = (await listing.json()) as {
          batches: Array<Record<string, unknown>>;
          total: number;
          page: number;
          limit: number;
        };
        assert.equal(result.total, 1);
        assert.equal(result.page, 1);
        assert.equal(result.limit, 9);
        assert.equal(result.batches[0]?._id, createdBatch._id);
        assert.equal("operatorEmail" in (result.batches[0] ?? {}), false);

        const escapedSearch = await request("/batches?search=%5B.*%5D");
        assert.equal(
          ((await escapedSearch.json()) as { total: number }).total,
          0,
        );
        const detail = await request(`/batches/${createdBatch._id}`);
        assert.equal(detail.status, 200);
        assert.equal(
          "operatorEmail" in ((await detail.json()) as { batch: object }).batch,
          false,
        );
      });

      await t.test("operator lists and mutations are scoped to the authenticated owner", async () => {
        const operatorAList = await request("/operator/batches", {
          identity: identities.operatorA,
        });
        const operatorABatches = ((await operatorAList.json()) as {
          batches: Array<{ _id: string; operatorEmail: string }>;
        }).batches;
        assert.deepEqual(
          operatorABatches.map(({ _id }) => _id),
          [createdBatch._id],
        );
        assert.equal(operatorABatches[0]?.operatorEmail, identities.operatorA.email);

        const operatorBList = await request("/operator/batches", {
          identity: identities.operatorB,
        });
        assert.equal(
          ((await operatorBList.json()) as { total: number }).total,
          0,
        );
        assert.equal(
          (
            await request(`/batches/${createdBatch._id}/orders`, {
              identity: identities.operatorB,
            })
          ).status,
          404,
        );
        const ownOrderList = await request(
          `/batches/${createdBatch._id}/orders`,
          { identity: identities.operatorA },
        );
        assert.equal(ownOrderList.status, 200);
        assert.deepEqual(
          ((await ownOrderList.json()) as { summary: object; orders: unknown[] }).summary,
          { totalOrders: 0, totalKgSold: 0, kgLeft: 10, revenue: 0 },
        );

        const otherOwnerUpdate = await request(`/batches/${createdBatch._id}`, {
          identity: identities.operatorB,
          method: "PATCH",
          body: { title: "Attempted takeover" },
        });
        const otherOwnerDelete = await request(`/batches/${createdBatch._id}`, {
          identity: identities.operatorB,
          method: "DELETE",
        });
        const otherOwnerStatus = await request(`/batches/${createdBatch._id}/status`, {
          identity: identities.operatorB,
          method: "PATCH",
          body: { status: "dispatched" },
        });
        assert.equal(otherOwnerUpdate.status, 404);
        assert.equal(otherOwnerDelete.status, 404);
        assert.equal(otherOwnerStatus.status, 404);

        const adminList = await request("/admin/batches", { identity: identities.admin });
        assert.equal(adminList.status, 200);
        assert.equal(((await adminList.json()) as { total: number }).total, 1);

        const buyerList = await request("/operator/batches", {
          identity: identities.buyer,
        });
        assert.equal(buyerList.status, 403);
      });

      await t.test("batch edits preserve sold stock and update crop snapshots only when requested", async () => {
        await Batch.updateOne(
          { _id: new Types.ObjectId(createdBatch._id) },
          { $set: { availableKg: 6 } },
        ).exec();

        const belowSold = await request(`/batches/${createdBatch._id}`, {
          identity: identities.operatorA,
          method: "PATCH",
          body: { totalKg: 3 },
        });
        assert.equal(belowSold.status, 409);

        const resized = await request(`/batches/${createdBatch._id}`, {
          identity: identities.operatorA,
          method: "PATCH",
          body: { totalKg: 8 },
        });
        assert.equal(resized.status, 200);
        const resizedBatch = ((await resized.json()) as {
          batch: { totalKg: number; availableKg: number; soldKg: number };
        }).batch;
        assert.deepEqual(
          {
            totalKg: resizedBatch.totalKg,
            availableKg: resizedBatch.availableKg,
            soldKg: resizedBatch.soldKg,
          },
          { totalKg: 8, availableKg: 4, soldKg: 4 },
        );

        const cropUpdate = await request(`/crops/${crop._id}`, {
          identity: identities.admin,
          method: "PATCH",
          body: { name: "Renamed Himsagar" },
        });
        assert.equal(cropUpdate.status, 200);
        const batchBeforeCropChange = await Batch.findById(createdBatch._id).lean().exec();
        assert.equal(batchBeforeCropChange?.cropName, "Himsagar Mango");

        const reactivateCrop = await request(`/crops/${alternateCrop._id}`, {
          identity: identities.admin,
          method: "PATCH",
          body: { isActive: true },
        });
        assert.equal(reactivateCrop.status, 200);
        const changedCrop = await request(`/batches/${createdBatch._id}`, {
          identity: identities.operatorA,
          method: "PATCH",
          body: { cropId: alternateCrop._id },
        });
        assert.equal(changedCrop.status, 200);
        const changedBatch = ((await changedCrop.json()) as {
          batch: { cropName: string; category: string };
        }).batch;
        assert.equal(changedBatch.cropName, "Updated Lychee");
        assert.equal(changedBatch.category, "Fruit");
      });

      await t.test("batch status transitions cascade only to relevant orders", async () => {
        const batchId = new Types.ObjectId(createdBatch._id);
        const commonOrder = {
          batchId,
          batchTitle: "Snapshot title",
          cropName: "Snapshot crop",
          image: "https://images.example.test/order.jpg",
          harvestDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
          operatorEmail: identities.operatorA.email,
          farmName: "A Farm",
          buyerName: "Test Buyer",
          buyerEmail: identities.buyer.email,
          buyerPhone: "01712345678",
          deliveryAddress: "Bagha, Rajshahi",
          deliveryDistrict: "Rajshahi",
          quantityKg: 2,
          pricePerKg: 120,
          deliveryCharge: 30,
          totalAmount: 270,
        };
        const [confirmed, pending] = await Promise.all([
          Order.create({
            ...commonOrder,
            tranId: `KH-${randomUUID().slice(0, 20)}`,
            status: "confirmed",
            paymentStatus: "paid",
          }),
          Order.create({
            ...commonOrder,
            tranId: `KH-${randomUUID().slice(0, 20)}`,
            status: "pending",
            paymentStatus: "unpaid",
          }),
        ]);
        await Payment.create({
          orderId: confirmed._id,
          batchId,
          tranId: confirmed.tranId,
          valId: "api-test-validation-id",
          amount: 270,
          status: "VALID",
          cardType: "bKash",
          buyerEmail: identities.buyer.email,
          operatorEmail: identities.operatorA.email,
          cropName: "Snapshot crop",
        });

        const dispatched = await request(`/batches/${createdBatch._id}/status`, {
          identity: identities.operatorA,
          method: "PATCH",
          body: { status: "dispatched" },
        });
        assert.equal(dispatched.status, 200);
        assert.equal(
          ((await dispatched.json()) as { ordersUpdated: number }).ordersUpdated,
          1,
        );
        assert.equal((await Order.findById(confirmed._id).lean().exec())?.status, "dispatched");
        assert.equal((await Order.findById(pending._id).lean().exec())?.status, "pending");

        const delivered = await request(`/batches/${createdBatch._id}/status`, {
          identity: identities.operatorA,
          method: "PATCH",
          body: { status: "delivered" },
        });
        assert.equal(delivered.status, 200);
        assert.equal((await Order.findById(confirmed._id).lean().exec())?.status, "delivered");
        const ordersPage = await request(
          `/batches/${createdBatch._id}/orders`,
          { identity: identities.operatorA },
        );
        const ordersPayload = (await ordersPage.json()) as {
          summary: {
            totalOrders: number;
            totalKgSold: number;
            kgLeft: number;
            revenue: number;
          };
          orders: Array<Record<string, unknown>>;
        };
        assert.deepEqual(ordersPayload.summary, {
          totalOrders: 2,
          totalKgSold: 2,
          kgLeft: 4,
          revenue: 270,
        });
        assert.equal("buyerEmail" in (ordersPayload.orders[0] ?? {}), false);
        assert.equal(
          (
            await request(`/batches/${createdBatch._id}/status`, {
              identity: identities.operatorA,
              method: "PATCH",
              body: { status: "dispatched" },
            })
          ).status,
          409,
        );

        const cancellationBatchResponse = await request("/batches", {
          identity: identities.operatorA,
          body: batchBody,
        });
        assert.equal(cancellationBatchResponse.status, 201);
        const cancellationBatchId = (
          (await cancellationBatchResponse.json()) as { batch: { _id: string } }
        ).batch._id;
        const cancellationBatchObjectId = new Types.ObjectId(cancellationBatchId);
        const [paidOrder, unpaidOrder] = await Promise.all([
          Order.create({
            ...commonOrder,
            batchId: cancellationBatchObjectId,
            tranId: `KH-${randomUUID().slice(0, 20)}`,
            status: "confirmed",
            paymentStatus: "paid",
          }),
          Order.create({
            ...commonOrder,
            batchId: cancellationBatchObjectId,
            tranId: `KH-${randomUUID().slice(0, 20)}`,
            status: "pending",
            paymentStatus: "unpaid",
          }),
        ]);
        const cancelled = await request(`/batches/${cancellationBatchId}/status`, {
          identity: identities.operatorA,
          method: "PATCH",
          body: { status: "cancelled" },
        });
        assert.equal(cancelled.status, 200);
        assert.equal(
          ((await cancelled.json()) as { ordersUpdated: number }).ordersUpdated,
          2,
        );
        assert.deepEqual(
          {
            status: (await Order.findById(paidOrder._id).lean().exec())?.status,
            paymentStatus: (await Order.findById(paidOrder._id).lean().exec())
              ?.paymentStatus,
          },
          { status: "cancelled", paymentStatus: "refund_pending" },
        );
        assert.deepEqual(
          {
            status: (await Order.findById(unpaidOrder._id).lean().exec())?.status,
            paymentStatus: (await Order.findById(unpaidOrder._id).lean().exec())
              ?.paymentStatus,
          },
          { status: "cancelled", paymentStatus: "unpaid" },
        );
      });

      await t.test("batch deletion blocks active orders and crop deletion reports references", async () => {
        const activeCount = await Batch.countDocuments({ cropId: crop._id }).exec();
        const adminCrops = await request("/admin/crops", { identity: identities.admin });
        const cropRows = ((await adminCrops.json()) as {
          crops: Array<{ _id: string; batchCount: number }>;
        }).crops;
        assert.equal(cropRows.find((item) => item._id === crop._id)?.batchCount, activeCount);

        const cropDelete = await request(`/crops/${crop._id}`, {
          identity: identities.admin,
          method: "DELETE",
        });
        assert.equal(cropDelete.status, 409);
        assert.match(
          ((await cropDelete.json()) as { message: string }).message,
          /used by 1 batch/,
        );

        const batchDelete = await request(`/batches/${createdBatch._id}`, {
          identity: identities.operatorA,
          method: "DELETE",
        });
        assert.equal(batchDelete.status, 409);

        await Order.updateMany(
          { batchId: createdBatch._id },
          { $set: { status: "failed", paymentStatus: "unpaid" } },
        ).exec();
        const deleted = await request(`/batches/${createdBatch._id}`, {
          identity: identities.operatorA,
          method: "DELETE",
        });
        assert.equal(deleted.status, 200);

        const unreferencedCropDelete = await request(`/crops/${inactiveCrop._id}`, {
          identity: identities.admin,
          method: "DELETE",
        });
        assert.equal(unreferencedCropDelete.status, 200);
      });

      await t.test("public search, filters, sorting, and nine-item pagination use query parameters", async () => {
        const vegetableCrop = await createCrop("Challenge Bitter Gourd", {
          category: "Vegetable",
        });
        const titles: string[] = [];

        for (let index = 0; index < 12; index += 1) {
          const title = `Challenge batch lot ${String(index).padStart(2, "0")}`;
          const response = await request("/batches", {
            identity: identities.operatorA,
            body: {
              ...batchBody,
              cropId: index === 11 ? vegetableCrop._id : crop._id,
              title,
              district: index < 3 ? "Bogura" : "Rajshahi",
              harvestDate: futureDate(index + 3),
              totalKg: 5,
              minOrderKg: 1,
              pricePerKg: 100 + index,
            },
          });
          assert.equal(response.status, 201);
          titles.push(
            ((await response.json()) as { batch: { title: string } }).batch.title,
          );
        }

        async function list(query: URLSearchParams) {
          const response = await request(`/batches?${query}`);
          assert.equal(response.status, 200);
          return (await response.json()) as {
            batches: Array<{ title: string; category: string; district: string }>;
            total: number;
            page: number;
            limit: number;
            totalPages: number;
          };
        }

        const titleSearch = await list(
          new URLSearchParams({ search: "batch lot 04" }),
        );
        assert.deepEqual(titleSearch.batches.map(({ title }) => title), [
          titles[4],
        ]);
        const cropSearch = await list(
          new URLSearchParams({ search: "bitter gourd" }),
        );
        assert.deepEqual(cropSearch.batches.map(({ title }) => title), [
          titles[11],
        ]);

        const vegetableFilter = await list(
          new URLSearchParams({ category: "Vegetable" }),
        );
        assert.deepEqual(
          vegetableFilter.batches.map(({ category }) => category),
          ["Vegetable"],
        );
        const districtFilter = await list(
          new URLSearchParams({ search: "Challenge", district: "Bogura" }),
        );
        assert.deepEqual(
          districtFilter.batches.map(({ district }) => district),
          ["Bogura", "Bogura", "Bogura"],
        );

        const ascending = await list(
          new URLSearchParams({ search: "Challenge", sort: "price-asc" }),
        );
        assert.deepEqual(
          ascending.batches.map(({ title }) => title),
          titles.slice(0, 9),
        );
        assert.deepEqual(
          {
            total: ascending.total,
            page: ascending.page,
            limit: ascending.limit,
            totalPages: ascending.totalPages,
          },
          { total: 12, page: 1, limit: 9, totalPages: 2 },
        );

        const descending = await list(
          new URLSearchParams({ search: "Challenge", sort: "price-desc" }),
        );
        assert.deepEqual(
          descending.batches.map(({ title }) => title),
          titles.slice().reverse().slice(0, 9),
        );
        const harvestDateAscending = await list(
          new URLSearchParams({
            search: "Challenge",
            sort: "harvestDate-asc",
          }),
        );
        assert.deepEqual(
          harvestDateAscending.batches.map(({ title }) => title),
          titles.slice(0, 9),
        );

        const secondPage = await list(
          new URLSearchParams({ search: "Challenge", page: "2" }),
        );
        assert.deepEqual(
          {
            total: secondPage.total,
            page: secondPage.page,
            limit: secondPage.limit,
            totalPages: secondPage.totalPages,
          },
          { total: 12, page: 2, limit: 9, totalPages: 2 },
        );
        assert.deepEqual(
          secondPage.batches.map(({ title }) => title),
          titles.slice(9),
        );

        const customLimit = await list(
          new URLSearchParams({
            search: "Challenge",
            sort: "price-asc",
            page: "2",
            limit: "5",
          }),
        );
        assert.deepEqual(
          {
            total: customLimit.total,
            page: customLimit.page,
            limit: customLimit.limit,
            totalPages: customLimit.totalPages,
          },
          { total: 12, page: 2, limit: 5, totalPages: 3 },
        );
        assert.deepEqual(
          customLimit.batches.map(({ title }) => title),
          titles.slice(5, 10),
        );
      });
    } finally {
      if (server?.listening) {
        await close(server);
      }
      if (connected) {
        await mongoose.connection.dropDatabase();
      }
      await mongoose.disconnect();
    }
  },
);
