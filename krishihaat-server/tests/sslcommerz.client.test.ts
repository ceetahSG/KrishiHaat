import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createSslCommerzClient,
  SslCommerzUnavailableError,
  type GatewayOrder,
  type SslCommerzConfig,
} from "../src/modules/payment/sslcommerz.client.js";

const config: SslCommerzConfig = {
  SERVER_URL: "https://api.example.test",
  SSLCOMMERZ_STORE_ID: "sandbox-store",
  SSLCOMMERZ_STORE_PASSWD: "sandbox-password",
  SSLCOMMERZ_IS_SANDBOX: true,
};

const order: GatewayOrder = {
  id: "675e2b3c4d5e6f7a8b9c0d1e",
  tranId: "KH-M9X2K1-4F9A2C",
  totalAmount: 1260,
  buyerName: "Test Buyer",
  buyerEmail: "buyer@example.test",
  buyerPhone: "01712345678",
  deliveryAddress: "House 12, Road 5, Dhaka",
  deliveryDistrict: "Dhaka",
  batchTitle: "Fresh mango",
  category: "Fruit",
};

test("SSLCommerz initialization uses server-calculated checkout details", async () => {
  let requestedUrl = "";
  let requestInit: RequestInit | undefined;
  const fetcher: typeof fetch = async (input, init) => {
    requestedUrl = String(input);
    requestInit = init;
    return new Response(
      JSON.stringify({
        status: "SUCCESS",
        GatewayPageURL: "https://sandbox.sslcommerz.com/gwprocess/v4/test",
      }),
      { status: 200 },
    );
  };
  const gateway = createSslCommerzClient(config, fetcher);

  const gatewayUrl = await gateway.initiatePayment(order);

  assert.equal(requestedUrl, "https://sandbox.sslcommerz.com/gwprocess/v4/api.php");
  assert.equal(requestInit?.method, "POST");
  assert.equal(
    requestInit?.headers &&
      (requestInit.headers as Record<string, string>)["content-type"],
    "application/x-www-form-urlencoded",
  );
  const form = new URLSearchParams(String(requestInit?.body));
  assert.equal(form.get("store_id"), config.SSLCOMMERZ_STORE_ID);
  assert.equal(form.get("store_passwd"), config.SSLCOMMERZ_STORE_PASSWD);
  assert.equal(form.get("total_amount"), "1260.00");
  assert.equal(form.get("currency"), "BDT");
  assert.equal(form.get("tran_id"), order.tranId);
  assert.equal(form.get("success_url"), `${config.SERVER_URL}/api/payments/success`);
  assert.equal(form.get("fail_url"), `${config.SERVER_URL}/api/payments/fail`);
  assert.equal(form.get("cancel_url"), `${config.SERVER_URL}/api/payments/cancel`);
  assert.equal(form.get("value_a"), order.id);
  assert.equal(gatewayUrl, "https://sandbox.sslcommerz.com/gwprocess/v4/test");
});

test("SSLCommerz rejects invalid gateway destinations and network failures", async () => {
  const invalidUrlGateway = createSslCommerzClient(config, async () =>
    new Response(
      JSON.stringify({
        status: "SUCCESS",
        GatewayPageURL: "https://payments.attacker.example/collect",
      }),
      { status: 200 },
    ),
  );
  await assert.rejects(
    invalidUrlGateway.initiatePayment(order),
    SslCommerzUnavailableError,
  );

  const unavailableGateway = createSslCommerzClient(config, async () => {
    throw new TypeError("fetch failed");
  });
  await assert.rejects(
    unavailableGateway.initiatePayment(order),
    SslCommerzUnavailableError,
  );
});

test("SSLCommerz validation uses the sandbox validation API", async () => {
  let requestedUrl = "";
  const gateway = createSslCommerzClient(config, async (input) => {
    requestedUrl = String(input);
    return new Response(JSON.stringify({ status: "VALID" }), { status: 200 });
  });

  const result = await gateway.validatePayment("VAL-123");

  const url = new URL(requestedUrl);
  assert.equal(
    `${url.origin}${url.pathname}`,
    "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php",
  );
  assert.equal(url.searchParams.get("val_id"), "VAL-123");
  assert.equal(url.searchParams.get("store_id"), config.SSLCOMMERZ_STORE_ID);
  assert.equal(url.searchParams.get("store_passwd"), config.SSLCOMMERZ_STORE_PASSWD);
  assert.equal(url.searchParams.get("format"), "json");
  assert.equal(url.searchParams.get("v"), "1");
  assert.deepEqual(result, { status: "VALID" });
});
