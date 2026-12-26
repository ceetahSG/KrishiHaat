import type { Env } from "../../config/env.js";

const INIT_URL = "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";
const VALIDATION_URL =
  "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";
const GATEWAY_TIMEOUT_MS = 15_000;

export interface GatewayOrder {
  id: string;
  tranId: string;
  totalAmount: number;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryDistrict: string;
  batchTitle: string;
  category: string;
}

export interface PaymentGateway {
  initiatePayment(order: GatewayOrder): Promise<string>;
  validatePayment(valId: string): Promise<unknown>;
}

export type SslCommerzConfig = Pick<
  Env,
  "SERVER_URL" | "SSLCOMMERZ_STORE_ID" | "SSLCOMMERZ_STORE_PASSWD" | "SSLCOMMERZ_IS_SANDBOX"
>;

export class SslCommerzUnavailableError extends Error {
  constructor() {
    super("SSLCommerz is unavailable");
    this.name = "SslCommerzUnavailableError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGatewayPageUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0) {
    return false;
  }

  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.endsWith(".sslcommerz.com") &&
      url.username.length === 0 &&
      url.password.length === 0
    );
  } catch {
    return false;
  }
}

async function readJson(response: Response): Promise<unknown> {
  if (!response.ok) {
    throw new SslCommerzUnavailableError();
  }

  try {
    return await response.json();
  } catch {
    throw new SslCommerzUnavailableError();
  }
}

export function createSslCommerzClient(
  config: SslCommerzConfig,
  fetcher: typeof fetch = fetch,
): PaymentGateway {
  if (!config.SSLCOMMERZ_IS_SANDBOX) {
    throw new Error("SSLCommerz production mode is not supported");
  }

  return {
    async initiatePayment(order) {
      const form = new URLSearchParams({
        store_id: config.SSLCOMMERZ_STORE_ID,
        store_passwd: config.SSLCOMMERZ_STORE_PASSWD,
        total_amount: order.totalAmount.toFixed(2),
        currency: "BDT",
        tran_id: order.tranId,
        success_url: `${config.SERVER_URL}/api/payments/success`,
        fail_url: `${config.SERVER_URL}/api/payments/fail`,
        cancel_url: `${config.SERVER_URL}/api/payments/cancel`,
        cus_name: order.buyerName,
        cus_email: order.buyerEmail,
        cus_phone: order.buyerPhone,
        cus_add1: order.deliveryAddress,
        cus_city: order.deliveryDistrict,
        cus_postcode: "1000",
        cus_country: "Bangladesh",
        shipping_method: "NO",
        product_name: order.batchTitle.slice(0, 250),
        product_category: order.category,
        product_profile: "general",
        value_a: order.id,
      });

      let response: Response;
      try {
        response = await fetcher(INIT_URL, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: form,
          signal: AbortSignal.timeout(GATEWAY_TIMEOUT_MS),
        });
      } catch {
        throw new SslCommerzUnavailableError();
      }

      const payload = await readJson(response);
      if (
        !isRecord(payload) ||
        payload.status !== "SUCCESS" ||
        !isGatewayPageUrl(payload.GatewayPageURL)
      ) {
        throw new SslCommerzUnavailableError();
      }
      return payload.GatewayPageURL;
    },

    async validatePayment(valId) {
      const url = new URL(VALIDATION_URL);
      url.searchParams.set("val_id", valId);
      url.searchParams.set("store_id", config.SSLCOMMERZ_STORE_ID);
      url.searchParams.set("store_passwd", config.SSLCOMMERZ_STORE_PASSWD);
      url.searchParams.set("format", "json");
      url.searchParams.set("v", "1");

      let response: Response;
      try {
        response = await fetcher(url, {
          method: "GET",
          signal: AbortSignal.timeout(GATEWAY_TIMEOUT_MS),
        });
      } catch {
        throw new SslCommerzUnavailableError();
      }
      return readJson(response);
    },
  };
}
