import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import { test } from "node:test";
import express from "express";
import mongoose, { Types } from "mongoose";
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
} from "jose";
import type { Role } from "../src/lib/constants.js";
import { createErrorHandler, notFoundHandler } from "../src/middlewares/error-handler.js";
import { Batch } from "../src/modules/batch/batch.model.js";
import { Order } from "../src/modules/order/order.model.js";
import { Payment } from "../src/modules/payment/payment.model.js";
import {
  SslCommerzUnavailableError,
  type GatewayOrder,
  type PaymentGateway,
} from "../src/modules/payment/sslcommerz.client.js";
import { User } from "../src/modules/user/user.model.js";
import { createApiRouter } from "../src/routes/index.js";

const mongoUri = process.env.AUTH_TEST_MONGODB_URI;
const KEY_ID = "order-payment-api-test-key";
const ISSUER = "https://order-payment-auth.example.test";
const CLIENT_URL = "https://client.example.test";

interface TestIdentity {
  id: string;
  email: string;
  role: Role;
}

interface CreatedOrder {
  orderId: string;
  tranId: string;
  totalAmount: number;
  gatewayUrl: string;
}

class FakePaymentGateway implements PaymentGateway {
  readonly initiationRequests: GatewayOrder[] = [];
  readonly validationRequests: string[] = [];
  readonly validations = new Map<string, unknown>();
  initializationUnavailable = false;
  private validationBarrier:
    | {
        valIds: Set<string>;
        expected: number;
        arrivals: number;
        promise: Promise<void>;
        release: () => void;
      }
    | undefined;

  synchronizeValidations(valIds: string[], expected = valIds.length): void {
    let releasePromise!: () => void;
    let rejectPromise!: (error: Error) => void;
    const promise = new Promise<void>((resolve, reject) => {
      releasePromise = resolve;
      rejectPromise = reject;
    });
    const timeout = setTimeout(() => {
      this.validationBarrier = undefined;
      rejectPromise(new Error("Timed out waiting for concurrent validations"));
    }, 10_000);
    timeout.unref();
    this.validationBarrier = {
      valIds: new Set(valIds),
      expected,
      arrivals: 0,
      promise,
      release: () => {
        clearTimeout(timeout);
        releasePromise();
      },
    };
  }

  async initiatePayment(order: GatewayOrder): Promise<string> {
    this.initiationRequests.push(order);
    if (this.initializationUnavailable) {
      throw new SslCommerzUnavailableError();
    }
    return "https://sandbox.sslcommerz.com/gwprocess/v4/test";
  }

  async validatePayment(valId: string): Promise<unknown> {
    this.validationRequests.push(valId);
    const barrier = this.validationBarrier;
    if (barrier?.valIds.has(valId)) {
      barrier.arrivals += 1;
      if (barrier.arrivals === barrier.expected) {
        this.validationBarrier = undefined;
        barrier.release();
      }
      await barrier.promise;
    }
    const result = this.validations.get(valId);
    if (result instanceof Error) {
      throw result;
    }
    return result;
  }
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

function validPaymentResult(
  order: CreatedOrder,
  valId: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    status: "VALID",
    tran_id: order.tranId,
    val_id: valId,
    amount: order.totalAmount.toFixed(2),
    currency: "BDT",
    card_type: "bKash",
    ...overrides,
  };
}

test(
  "buyer orders and SSLCommerz callbacks enforce ownership and safe payment finalization",
  { skip: !mongoUri ? "Set AUTH_TEST_MONGODB_URI to run order/payment API tests" : false },
  async () => {
    assert.ok(mongoUri);
    const databaseName = `krishihaat_order_payment_test_${randomUUID().replaceAll("-", "")}`;
    let connected = false;
    let server: Server | undefined;

    try {
      await mongoose.connect(mongoUri, { dbName: databaseName });
      connected = true;
      await Promise.all([User.init(), Batch.init(), Order.init(), Payment.init()]);

      const [buyerARecord, buyerBRecord, operatorRecord, adminRecord] = await Promise.all([
        User.create({
          name: "Buyer A",
          email: "buyer-a-orders@example.test",
          role: "user",
        }),
        User.create({
          name: "Buyer B",
          email: "buyer-b-orders@example.test",
          role: "user",
        }),
        User.create({
          name: "Test Operator",
          email: "operator-orders@example.test",
          role: "operator",
          isVerified: true,
          farmName: "Test Farm",
        }),
        User.create({
          name: "Test Admin",
          email: "admin-orders@example.test",
          role: "admin",
        }),
      ]);

      const buyerA: TestIdentity = {
        id: buyerARecord._id.toString(),
        email: buyerARecord.email,
        role: "user",
      };
      const buyerB: TestIdentity = {
        id: buyerBRecord._id.toString(),
        email: buyerBRecord.email,
        role: "user",
      };
      const operator: TestIdentity = {
        id: operatorRecord._id.toString(),
        email: operatorRecord.email,
        role: "operator",
      };
      const admin: TestIdentity = {
        id: adminRecord._id.toString(),
        email: adminRecord.email,
        role: "admin",
      };

      async function createBatch(
        title: string,
        options: {
          availableKg?: number;
          harvestDate?: Date;
          minOrderKg?: number;
          pricePerKg?: number;
          status?: "open" | "dispatched";
          totalKg?: number;
          deliveryCharge?: number;
        } = {},
      ) {
        const totalKg = options.totalKg ?? 20;
        return Batch.create({
          cropId: new Types.ObjectId(),
          cropName: "Himsagar Mango",
          category: "Fruit",
          title,
          description: "Fresh mangoes from a test farm",
          image: "https://images.example.test/mango.png",
          district: "Dhaka",
          harvestDate: options.harvestDate ?? new Date(Date.now() + 30 * 86_400_000),
          totalKg,
          availableKg: options.availableKg ?? totalKg,
          pricePerKg: options.pricePerKg ?? 100,
          minOrderKg: options.minOrderKg ?? 2,
          deliveryCharge: options.deliveryCharge ?? 12.5,
          status: options.status ?? "open",
          operatorEmail: operator.email,
          operatorName: "Test Operator",
          farmName: "Test Farm",
        });
      }

      const pricedBatch = await createBatch("Priced Mango Batch", {
        totalKg: 20,
        availableKg: 10,
        pricePerKg: 100.25,
        minOrderKg: 2,
        deliveryCharge: 12.5,
      });
      const limitedBatch = await createBatch("Limited Mango Batch", {
        totalKg: 3,
        availableKg: 3,
        pricePerKg: 10,
        minOrderKg: 1,
        deliveryCharge: 0,
      });
      const closedBatch = await createBatch("Closed Batch", {
        status: "dispatched",
      });
      const expiredBatch = await createBatch("Expired Batch");
      await Batch.updateOne(
        { _id: expiredBatch._id },
        { $set: { harvestDate: new Date(Date.now() - 86_400_000) } },
      ).exec();
      const soldOutBatch = await createBatch("Sold Out Batch", {
        totalKg: 5,
        availableKg: 0,
        minOrderKg: 1,
      });

      const { privateKey, publicKey } = await generateKeyPair("EdDSA");
      const jwk = await exportJWK(publicKey);
      const gateway = new FakePaymentGateway();
      const app = express();
      app.use(express.json());
      app.use(express.urlencoded({ extended: false }));
      app.use(
        "/api",
        createApiRouter(
          {
            BETTER_AUTH_URL: ISSUER,
            CLIENT_URL,
            SERVER_URL: ISSUER,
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
            paymentGateway: gateway,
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
        return new SignJWT({ email: identity.email, role: identity.role })
          .setProtectedHeader({ alg: "EdDSA", kid: KEY_ID })
          .setIssuer(ISSUER)
          .setAudience(ISSUER)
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
          form?: URLSearchParams;
        } = {},
      ): Promise<Response> {
        const headers: Record<string, string> = {};
        if (options.identity) {
          headers.authorization = `Bearer ${await tokenFor(options.identity)}`;
        }
        if (options.body) {
          headers["content-type"] = "application/json";
        }
        if (options.form) {
          headers["content-type"] = "application/x-www-form-urlencoded";
        }
        return fetch(`${baseUrl}${path}`, {
          method:
            options.method ??
            (options.body || options.form ? "POST" : "GET"),
          headers,
          ...(options.body
            ? { body: JSON.stringify(options.body) }
            : options.form
              ? { body: options.form }
              : {}),
          redirect: "manual",
        });
      }

      async function startOrder(
        identity: TestIdentity,
        batchId: string,
        quantityKg: number,
        additionalFields: Record<string, unknown> = {},
      ): Promise<{ response: Response; payload: Record<string, unknown> }> {
        const response = await request("/orders", {
          identity,
          body: {
            batchId,
            quantityKg,
            buyerPhone: "01712345678",
            deliveryDistrict: "Dhaka",
            deliveryAddress: "House 12, Road 5, Dhanmondi",
            ...additionalFields,
          },
        });
        return {
          response,
          payload: (await response.json()) as Record<string, unknown>,
        };
      }

      async function callback(
        path: "success" | "fail" | "cancel",
        tranId: string,
        valId?: string,
      ): Promise<Response> {
        const form = new URLSearchParams({
          tran_id: tranId,
          ...(valId ? { val_id: valId } : {}),
          status: "VALID",
          amount: "0.01",
          currency: "NOT-TRUSTED",
          card_type: "client-supplied",
        });
        return request(`/payments/${path}`, { method: "POST", form });
      }

      function createdOrder(payload: Record<string, unknown>): CreatedOrder {
        return {
          orderId: String(payload.orderId),
          tranId: String(payload.tranId),
          totalAmount: Number(payload.totalAmount),
          gatewayUrl: String(payload.gatewayUrl),
        };
      }

      async function locationFor(response: Response): Promise<URL> {
        assert.equal(response.status, 303);
        const location = response.headers.get("location");
        assert.ok(location);
        return new URL(location);
      }

      const forbidden = await request("/orders", {
        identity: operator,
        body: {
          batchId: pricedBatch._id.toString(),
          quantityKg: 2,
          buyerPhone: "01712345678",
          deliveryDistrict: "Dhaka",
          deliveryAddress: "House 12, Road 5, Dhanmondi",
        },
      });
      assert.equal(forbidden.status, 403);
      const missingTransaction = await request("/payments/success", {
        method: "POST",
        form: new URLSearchParams({ val_id: "VAL-MISSING-TRAN" }),
      });
      assert.equal(missingTransaction.status, 400);
      const oversizedTransaction = await request("/payments/fail", {
        method: "POST",
        form: new URLSearchParams({ tran_id: "X".repeat(31) }),
      });
      assert.equal(oversizedTransaction.status, 400);

      const belowMinimum = await startOrder(buyerA, pricedBatch._id.toString(), 1);
      assert.equal(belowMinimum.response.status, 400);
      const fractionalQuantity = await startOrder(
        buyerA,
        pricedBatch._id.toString(),
        2.5,
      );
      assert.equal(fractionalQuantity.response.status, 400);
      const aboveAvailable = await startOrder(buyerA, pricedBatch._id.toString(), 11);
      assert.equal(aboveAvailable.response.status, 409);
      const closed = await startOrder(buyerA, closedBatch._id.toString(), 2);
      assert.equal(closed.response.status, 409);
      const expired = await startOrder(buyerA, expiredBatch._id.toString(), 2);
      assert.equal(expired.response.status, 409);
      const soldOut = await startOrder(buyerA, soldOutBatch._id.toString(), 1);
      assert.equal(soldOut.response.status, 409);

      const started = await startOrder(
        buyerA,
        pricedBatch._id.toString(),
        2,
        {
          buyerEmail: buyerB.email,
          buyerName: "Spoofed Name",
          operatorEmail: buyerB.email,
          pricePerKg: 0.01,
          deliveryCharge: 0,
          totalAmount: 0.01,
          status: "confirmed",
          paymentStatus: "paid",
        },
      );
      assert.equal(started.response.status, 201);
      const order = createdOrder(started.payload);
      assert.equal(order.totalAmount, 213);
      assert.equal(order.gatewayUrl, "https://sandbox.sslcommerz.com/gwprocess/v4/test");

      const savedOrder = await Order.findById(order.orderId).lean().exec();
      assert.ok(savedOrder);
      assert.equal(savedOrder.buyerEmail, buyerA.email);
      assert.equal(savedOrder.buyerName, "Buyer A");
      assert.equal(savedOrder.operatorEmail, operator.email);
      assert.equal(savedOrder.pricePerKg, 100.25);
      assert.equal(savedOrder.deliveryCharge, 12.5);
      assert.equal(savedOrder.totalAmount, 213);
      assert.equal(savedOrder.status, "pending");
      assert.equal(savedOrder.paymentStatus, "unpaid");
      assert.equal(savedOrder.buyerPhone, "01712345678");
      assert.equal((await Batch.findById(pricedBatch._id).lean().exec())?.availableKg, 10);
      assert.equal(gateway.initiationRequests.at(-1)?.totalAmount, 213);

      const crossBuyerOrder = await request(`/orders/${order.orderId}`, {
        identity: buyerB,
      });
      assert.equal(crossBuyerOrder.status, 404);
      const buyerBOrders = await request("/orders/my", { identity: buyerB });
      assert.equal((await buyerBOrders.json()).total, 0);
      const buyerBPayments = await request("/payments/my", { identity: buyerB });
      assert.equal((await buyerBPayments.json()).total, 0);
      const buyerAStats = await request("/orders/my/stats", { identity: buyerA });
      assert.deepEqual(await buyerAStats.json(), {
        success: true,
        totalOrders: 1,
        activeOrders: 0,
        totalKgPurchased: 0,
        totalSpent: 0,
      });

      const wrongTransactionOrderResult = await startOrder(
        buyerA,
        pricedBatch._id.toString(),
        2,
      );
      const wrongTransactionOrder = createdOrder(wrongTransactionOrderResult.payload);
      const wrongTranValId = "VAL-WRONG-TRAN";
      gateway.validations.set(
        wrongTranValId,
        validPaymentResult(wrongTransactionOrder, wrongTranValId, {
          tran_id: "KH-NOT-THIS-ORDER",
        }),
      );
      const wrongTranRedirect = await locationFor(
        await callback("success", wrongTransactionOrder.tranId, wrongTranValId),
      );
      assert.equal(wrongTranRedirect.pathname, "/payment/success");
      assert.equal(wrongTranRedirect.searchParams.get("result"), "unknown");

      const wrongAmountOrderResult = await startOrder(
        buyerA,
        pricedBatch._id.toString(),
        2,
      );
      const wrongAmountOrder = createdOrder(wrongAmountOrderResult.payload);
      const wrongAmountValId = "VAL-WRONG-AMOUNT";
      gateway.validations.set(
        wrongAmountValId,
        validPaymentResult(wrongAmountOrder, wrongAmountValId, { amount: "999.99" }),
      );
      const wrongAmountRedirect = await locationFor(
        await callback("success", wrongAmountOrder.tranId, wrongAmountValId),
      );
      assert.equal(wrongAmountRedirect.pathname, "/payment/success");
      assert.equal(wrongAmountRedirect.searchParams.get("result"), "unknown");

      const wrongCurrencyOrderResult = await startOrder(
        buyerA,
        pricedBatch._id.toString(),
        2,
      );
      const wrongCurrencyOrder = createdOrder(wrongCurrencyOrderResult.payload);
      const wrongCurrencyValId = "VAL-WRONG-CURRENCY";
      gateway.validations.set(
        wrongCurrencyValId,
        validPaymentResult(wrongCurrencyOrder, wrongCurrencyValId, {
          currency: "USD",
        }),
      );
      const wrongCurrencyRedirect = await locationFor(
        await callback("success", wrongCurrencyOrder.tranId, wrongCurrencyValId),
      );
      assert.equal(wrongCurrencyRedirect.pathname, "/payment/success");
      assert.equal(wrongCurrencyRedirect.searchParams.get("result"), "unknown");
      assert.equal(
        (await Order.findById(wrongAmountOrder.orderId).lean().exec())?.paymentStatus,
        "unpaid",
      );
      assert.equal(
        await Payment.countDocuments({
          tranId: {
            $in: [
              wrongTransactionOrder.tranId,
              wrongAmountOrder.tranId,
              wrongCurrencyOrder.tranId,
            ],
          },
        }),
        0,
      );
      assert.equal((await Batch.findById(pricedBatch._id).lean().exec())?.availableKg, 10);

      const missingValidationIdOrderResult = await startOrder(
        buyerA,
        pricedBatch._id.toString(),
        2,
      );
      const missingValidationIdOrder = createdOrder(
        missingValidationIdOrderResult.payload,
      );
      const missingValidationIdRedirect = await locationFor(
        await callback("success", missingValidationIdOrder.tranId),
      );
      assert.equal(missingValidationIdRedirect.pathname, "/payment/success");
      assert.equal(missingValidationIdRedirect.searchParams.get("result"), "unknown");
      assert.equal(
        (await Order.findById(missingValidationIdOrder.orderId).lean().exec())
          ?.paymentStatus,
        "unpaid",
      );

      const unavailableOrderResult = await startOrder(
        buyerA,
        pricedBatch._id.toString(),
        2,
      );
      const unavailableOrder = createdOrder(unavailableOrderResult.payload);
      const unavailableValId = "VAL-UNAVAILABLE";
      gateway.validations.set(
        unavailableValId,
        new SslCommerzUnavailableError(),
      );
      const unavailableRedirect = await locationFor(
        await callback("success", unavailableOrder.tranId, unavailableValId),
      );
      assert.equal(unavailableRedirect.pathname, "/payment/success");
      assert.equal(unavailableRedirect.searchParams.get("result"), "processing");
      assert.equal(
        (await Order.findById(unavailableOrder.orderId).lean().exec())?.status,
        "pending",
      );

      const failedResult = await startOrder(
        buyerA,
        pricedBatch._id.toString(),
        2,
      );
      const failedOrder = createdOrder(failedResult.payload);
      await locationFor(await callback("fail", failedOrder.tranId));
      await locationFor(await callback("fail", failedOrder.tranId));
      assert.equal(
        (await Order.findById(failedOrder.orderId).lean().exec())?.status,
        "failed",
      );
      assert.equal(
        await Payment.countDocuments({ tranId: failedOrder.tranId, status: "FAILED" }),
        1,
      );

      const cancelledResult = await startOrder(
        buyerA,
        pricedBatch._id.toString(),
        2,
      );
      const cancelledOrder = createdOrder(cancelledResult.payload);
      await locationFor(await callback("cancel", cancelledOrder.tranId));
      await locationFor(await callback("cancel", cancelledOrder.tranId));
      assert.equal(
        (await Order.findById(cancelledOrder.orderId).lean().exec())?.status,
        "failed",
      );
      assert.equal(
        await Payment.countDocuments({
          tranId: cancelledOrder.tranId,
          status: "CANCELLED",
        }),
        1,
      );

      gateway.initializationUnavailable = true;
      const initFailureResult = await startOrder(
        buyerA,
        pricedBatch._id.toString(),
        2,
      );
      gateway.initializationUnavailable = false;
      assert.equal(initFailureResult.response.status, 502);
      const failedInitTranId = gateway.initiationRequests.at(-1)?.tranId;
      assert.ok(failedInitTranId);
      const failedInitOrder = await Order.findOne({ tranId: failedInitTranId })
        .lean()
        .exec();
      assert.ok(failedInitOrder);
      assert.equal(failedInitOrder.status, "failed");
      assert.equal(failedInitOrder.paymentStatus, "unpaid");
      assert.equal(await Payment.countDocuments({ tranId: failedInitTranId }), 0);

      const validValId = "VAL-SUCCESS";
      gateway.validations.set(validValId, validPaymentResult(order, validValId));
      const duplicateCallbacks = await Promise.all([
        callback("success", order.tranId, validValId),
        callback("success", order.tranId, validValId),
      ]);
      const successLocations = await Promise.all(
        duplicateCallbacks.map(locationFor),
      );
      assert.ok(
        successLocations.every(
          (location) =>
            ["confirmed", "processing"].includes(
              location.searchParams.get("result") ?? "",
            ),
        ),
      );
      const paidOrder = await Order.findById(order.orderId).lean().exec();
      assert.equal(paidOrder?.status, "confirmed");
      assert.equal(paidOrder?.paymentStatus, "paid");
      assert.equal(
        (await Batch.findById(pricedBatch._id).lean().exec())?.availableKg,
        8,
      );
      assert.equal(
        await Payment.countDocuments({ tranId: order.tranId, status: "VALID" }),
        1,
      );
      const storedValidPayment = await Payment.findOne({
        tranId: order.tranId,
        status: "VALID",
      })
        .lean()
        .exec();
      assert.equal(storedValidPayment?.amount, 213);
      assert.equal(storedValidPayment?.currency, "BDT");
      assert.equal(storedValidPayment?.valId, validValId);
      assert.equal(storedValidPayment?.cardType, "bKash");

      const buyerPayments = await request("/payments/my", { identity: buyerA });
      const buyerPaymentsPayload = await buyerPayments.json();
      assert.equal(buyerPaymentsPayload.total, 3);
      assert.equal(buyerPaymentsPayload.payments[0].valId, undefined);
      const buyerOrderList = await request("/orders/my", { identity: buyerA });
      assert.equal((await buyerOrderList.json()).total, 9);

      const limitedOrderAResult = await startOrder(
        buyerA,
        limitedBatch._id.toString(),
        2,
      );
      const limitedOrderBResult = await startOrder(
        buyerB,
        limitedBatch._id.toString(),
        2,
      );
      const limitedOrderA = createdOrder(limitedOrderAResult.payload);
      const limitedOrderB = createdOrder(limitedOrderBResult.payload);
      const limitedValA = "VAL-LIMITED-A";
      const limitedValB = "VAL-LIMITED-B";
      gateway.validations.set(
        limitedValA,
        validPaymentResult(limitedOrderA, limitedValA),
      );
      gateway.validations.set(
        limitedValB,
        validPaymentResult(limitedOrderB, limitedValB),
      );
      gateway.synchronizeValidations([limitedValA, limitedValB]);
      const limitedCallbackLocations = await Promise.all([
        callback("success", limitedOrderA.tranId, limitedValA),
        callback("success", limitedOrderB.tranId, limitedValB),
      ]);
      const limitedRedirects = await Promise.all(
        limitedCallbackLocations.map(locationFor),
      );
      assert.equal(
        limitedRedirects.filter(
          (location) => location.searchParams.get("result") === "confirmed",
        ).length,
        1,
      );
      const refundRedirect = limitedRedirects.find(
        (location) =>
          location.searchParams.get("result") === "refund_pending",
      );
      assert.ok(refundRedirect);
      assert.match(refundRedirect.searchParams.get("message") ?? "", /sold out/i);
      assert.match(refundRedirect.searchParams.get("message") ?? "", /refund is pending/i);
      assert.equal(
        (await Batch.findById(limitedBatch._id).lean().exec())?.availableKg,
        1,
      );
      const limitedOrders = await Order.find({
        _id: { $in: [limitedOrderA.orderId, limitedOrderB.orderId] },
      })
        .lean()
        .exec();
      assert.equal(
        limitedOrders.filter((candidate) => candidate.paymentStatus === "paid").length,
        1,
      );
      assert.equal(
        limitedOrders.filter(
          (candidate) =>
            candidate.status === "cancelled" &&
            candidate.paymentStatus === "refund_pending",
        ).length,
        1,
      );
      assert.equal(
        await Payment.countDocuments({
          tranId: { $in: [limitedOrderA.tranId, limitedOrderB.tranId] },
          status: "VALID",
        }),
        2,
      );

      const buyerBPaymentHistory = await request("/payments/my", { identity: buyerB });
      assert.equal((await buyerBPaymentHistory.json()).total, 1);

      const buyerStatsBeforeFixture = await request("/orders/my/stats", {
        identity: buyerA,
      });
      const statsBeforeFixture = await buyerStatsBeforeFixture.json();
      const adminPaymentsBeforeFixture = await request("/admin/payments", {
        identity: admin,
      });
      const revenueBeforeFixture = (
        (await adminPaymentsBeforeFixture.json()) as {
          totalValidRevenue: number;
        }
      ).totalValidRevenue;

      const fixtureStarted = await startOrder(
        buyerA,
        pricedBatch._id.toString(),
        2,
      );
      const fixtureOrder = createdOrder(fixtureStarted.payload);
      await Order.updateOne(
        { _id: fixtureOrder.orderId },
        {
          $set: {
            status: "confirmed",
            paymentStatus: "paid",
            isTestFixture: true,
          },
        },
      ).exec();
      const storedFixtureOrder = await Order.findById(fixtureOrder.orderId)
        .lean()
        .exec();
      assert.ok(storedFixtureOrder);
      await Payment.create({
        orderId: storedFixtureOrder._id,
        batchId: storedFixtureOrder.batchId,
        tranId: storedFixtureOrder.tranId,
        valId: "SEED-FIXTURE-TEST",
        amount: storedFixtureOrder.totalAmount,
        currency: "BDT",
        status: "VALID",
        isTestFixture: true,
        cardType: "Demo fixture",
        buyerEmail: storedFixtureOrder.buyerEmail,
        operatorEmail: storedFixtureOrder.operatorEmail,
        cropName: storedFixtureOrder.cropName,
      });

      const validationCountBeforeFixtureCallback =
        gateway.validationRequests.length;
      const fixtureCallback = await locationFor(
        await callback("success", fixtureOrder.tranId, "SEED-FIXTURE-TEST"),
      );
      assert.equal(fixtureCallback.searchParams.get("result"), "unknown");
      assert.equal(
        gateway.validationRequests.length,
        validationCountBeforeFixtureCallback,
      );

      const fixtureBuyerOrders = await request("/orders/my", { identity: buyerA });
      const buyerFixtureOrder = (
        (await fixtureBuyerOrders.json()) as {
          orders: Array<{ tranId: string; isTestFixture: boolean }>;
        }
      ).orders.find((candidate) => candidate.tranId === fixtureOrder.tranId);
      assert.equal(buyerFixtureOrder?.isTestFixture, true);

      const fixtureBuyerPayments = await request("/payments/my", {
        identity: buyerA,
      });
      const buyerFixturePayment = (
        (await fixtureBuyerPayments.json()) as {
          payments: Array<{ tranId: string; isTestFixture: boolean }>;
        }
      ).payments.find((candidate) => candidate.tranId === fixtureOrder.tranId);
      assert.equal(buyerFixturePayment?.isTestFixture, true);

      const fixtureAdminPayments = await request("/admin/payments", {
        identity: admin,
      });
      const fixtureAdminPayload = (await fixtureAdminPayments.json()) as {
        payments: Array<{ tranId: string; isTestFixture: boolean }>;
        totalValidRevenue: number;
      };
      assert.equal(
        fixtureAdminPayload.payments.find(
          (candidate) => candidate.tranId === fixtureOrder.tranId,
        )?.isTestFixture,
        true,
      );
      assert.equal(fixtureAdminPayload.totalValidRevenue, revenueBeforeFixture);

      const buyerStatsAfterFixture = await request("/orders/my/stats", {
        identity: buyerA,
      });
      const statsAfterFixture = (await buyerStatsAfterFixture.json()) as {
        totalKgPurchased: number;
        totalSpent: number;
      };
      assert.deepEqual(
        {
          totalKgPurchased: statsAfterFixture.totalKgPurchased,
          totalSpent: statsAfterFixture.totalSpent,
        },
        {
          totalKgPurchased: (statsBeforeFixture as { totalKgPurchased: number })
            .totalKgPurchased,
          totalSpent: (statsBeforeFixture as { totalSpent: number }).totalSpent,
        },
      );
    } finally {
      if (server) {
        await close(server);
      }
      if (connected) {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
      }
    }
  },
);
