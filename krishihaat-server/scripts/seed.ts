import { createHash } from "node:crypto";
import { Types } from "mongoose";
import { z } from "zod";
import { connectDb, disconnectDb } from "../src/config/db.js";
import { connectMongoClient, disconnectMongoClient, getAuthDb, getMongoClient } from "../src/config/mongo-client.js";
import { loadEnv } from "../src/config/env.js";
import { logger, serializeError } from "../src/lib/logger.js";
import { createAuth } from "../src/modules/auth/auth.js";
import { Batch } from "../src/modules/batch/batch.model.js";
import { Crop } from "../src/modules/crop/crop.model.js";
import { Order } from "../src/modules/order/order.model.js";
import { Payment } from "../src/modules/payment/payment.model.js";
import { User } from "../src/modules/user/user.model.js";

const seedCredentialsSchema = z
  .object({
    SEED_ADMIN_EMAIL: z.string().trim().email(),
    SEED_ADMIN_PASSWORD: z.string().min(12),
    SEED_OPERATOR_A_EMAIL: z.string().trim().email(),
    SEED_OPERATOR_A_PASSWORD: z.string().min(12),
    SEED_OPERATOR_B_EMAIL: z.string().trim().email(),
    SEED_OPERATOR_B_PASSWORD: z.string().min(12),
    SEED_BUYER_EMAIL: z.string().trim().email(),
    SEED_BUYER_PASSWORD: z.string().min(12),
  })
  .superRefine((credentials, context) => {
    const emails = [
      credentials.SEED_ADMIN_EMAIL,
      credentials.SEED_OPERATOR_A_EMAIL,
      credentials.SEED_OPERATOR_B_EMAIL,
      credentials.SEED_BUYER_EMAIL,
    ].map((email) => email.toLowerCase());
    if (new Set(emails).size !== emails.length) {
      context.addIssue({
        code: "custom",
        message: "Each seeded account must use a distinct email address",
      });
    }

    for (const [key, password] of Object.entries(credentials)) {
      if (!key.endsWith("_PASSWORD")) {
        continue;
      }
      if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
        context.addIssue({
          code: "custom",
          path: [key],
          message: "Passwords must include at least one uppercase and one lowercase letter",
        });
      }
    }
  });

type SeedAccount = {
  email: string;
  password: string;
  name: string;
  role: "user" | "operator" | "admin";
  farmName: string | null;
};

const crops = [
  {
    key: "himsagar-mango",
    name: "Demo Himsagar Mango",
    category: "Fruit",
    season: "Summer",
    description: "Sample mango crop for testing the KrishiHaat marketplace.",
  },
  {
    key: "jackfruit",
    name: "Demo Jackfruit",
    category: "Fruit",
    season: "Summer",
    description: "Sample jackfruit crop for testing the KrishiHaat marketplace.",
  },
  {
    key: "tomato",
    name: "Demo Tomato",
    category: "Vegetable",
    season: "Winter",
    description: "Sample tomato crop for testing the KrishiHaat marketplace.",
  },
  {
    key: "potato",
    name: "Demo Potato",
    category: "Vegetable",
    season: "Winter",
    description: "Sample potato crop for testing the KrishiHaat marketplace.",
  },
  {
    key: "aromatic-rice",
    name: "Demo Aromatic Rice",
    category: "Rice & Grain",
    season: "Aman",
    description: "Sample aromatic rice crop for testing the KrishiHaat marketplace.",
  },
  {
    key: "rohu",
    name: "Demo Rohu",
    category: "Fish",
    season: "Year-round",
    description: "Sample rohu crop for testing the KrishiHaat marketplace.",
  },
  {
    key: "sundarbans-honey",
    name: "Demo Sundarbans Honey",
    category: "Honey & Dairy",
    season: "Spring",
    description: "Sample honey crop for testing the KrishiHaat marketplace.",
  },
  {
    key: "turmeric",
    name: "Demo Turmeric",
    category: "Spice",
    season: "Winter",
    description: "Sample turmeric crop for testing the KrishiHaat marketplace.",
  },
] as const;

const batches = [
  { key: "mango-open", crop: "himsagar-mango", title: "Demo — Barind Himsagar Mango", operator: "a", district: "Rajshahi", totalKg: 100, availableKg: 95, pricePerKg: 125, status: "open" },
  { key: "jackfruit-open", crop: "jackfruit", title: "Demo — Gazipur Jackfruit", operator: "b", district: "Gazipur", totalKg: 60, availableKg: 60, pricePerKg: 80, status: "open" },
  { key: "tomato-open", crop: "tomato", title: "Demo — Bogura Field Tomato", operator: "a", district: "Bogura", totalKg: 80, availableKg: 80, pricePerKg: 45, status: "open" },
  { key: "potato-delivered", crop: "potato", title: "Demo — Rangpur Potato", operator: "b", district: "Rangpur", totalKg: 50, availableKg: 42, pricePerKg: 35, status: "delivered" },
  { key: "rice-open", crop: "aromatic-rice", title: "Demo — Naogaon Aromatic Rice", operator: "a", district: "Naogaon", totalKg: 120, availableKg: 120, pricePerKg: 90, status: "open" },
  { key: "rohu-dispatched", crop: "rohu", title: "Demo — Mymensingh Rohu", operator: "b", district: "Mymensingh", totalKg: 40, availableKg: 35, pricePerKg: 280, status: "dispatched" },
  { key: "honey-sold-out", crop: "sundarbans-honey", title: "Demo — Sundarbans Honey (sold out)", operator: "a", district: "Khulna", totalKg: 20, availableKg: 0, pricePerKg: 650, status: "open" },
  { key: "turmeric-open", crop: "turmeric", title: "Demo — Kushtia Turmeric", operator: "b", district: "Kushtia", totalKg: 35, availableKg: 35, pricePerKg: 110, status: "open" },
  { key: "mango-second-open", crop: "himsagar-mango", title: "Demo — Chapai Mango", operator: "a", district: "Chapainawabganj", totalKg: 75, availableKg: 75, pricePerKg: 115, status: "open" },
  { key: "rice-second-open", crop: "aromatic-rice", title: "Demo — Dinajpur Rice", operator: "b", district: "Dinajpur", totalKg: 90, availableKg: 90, pricePerKg: 82, status: "open" },
  { key: "tomato-cancelled", crop: "tomato", title: "Demo — Pabna Tomato (cancelled)", operator: "a", district: "Pabna", totalKg: 30, availableKg: 30, pricePerKg: 40, status: "cancelled" },
] as const;

type BatchSeed = (typeof batches)[number];

const orderFixtures = [
  { key: "paid-confirmed", batch: "mango-open", quantityKg: 5, status: "confirmed", paymentStatus: "paid", paymentResult: "VALID", daysAgo: 3 },
  { key: "paid-dispatched", batch: "rohu-dispatched", quantityKg: 5, status: "dispatched", paymentStatus: "paid", paymentResult: "VALID", daysAgo: 5 },
  { key: "paid-delivered", batch: "potato-delivered", quantityKg: 8, status: "delivered", paymentStatus: "paid", paymentResult: "VALID", daysAgo: 10 },
  { key: "refund-pending", batch: "honey-sold-out", quantityKg: 2, status: "cancelled", paymentStatus: "refund_pending", paymentResult: "VALID", daysAgo: 1 },
  { key: "payment-failed", batch: "tomato-open", quantityKg: 3, status: "failed", paymentStatus: "unpaid", paymentResult: "FAILED", daysAgo: 2 },
  { key: "payment-cancelled", batch: "jackfruit-open", quantityKg: 2, status: "failed", paymentStatus: "unpaid", paymentResult: "CANCELLED", daysAgo: 4 },
] as const;

function stableObjectId(key: string): Types.ObjectId {
  const hex = createHash("sha256")
    .update(`krishihaat-seed:${key}`)
    .digest("hex")
    .slice(0, 24);
  return new Types.ObjectId(hex);
}

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 86_400_000);
}

async function ensureAccount(
  auth: ReturnType<typeof createAuth>,
  account: SeedAccount,
  clientUrl: string,
  authUrl: string,
): Promise<void> {
  const email = account.email.trim().toLowerCase();
  const existing = await User.findOne({ email }).select("_id").lean().exec();

  if (!existing) {
    await auth.api.signUpEmail({
      body: {
        name: account.name,
        email,
        password: account.password,
        role: account.role === "admin" ? "user" : account.role,
        ...(account.farmName ? { farmName: account.farmName } : {}),
        phone: "01712345678",
        district: "Dhaka",
        address: "Demo account for KrishiHaat testing",
      },
      headers: new Headers({
        origin: clientUrl,
        host: new URL(authUrl).host,
      }),
    });
  }

  await User.updateOne(
    { email },
    {
      $set: {
        name: account.name,
        role: account.role,
        isVerified: account.role === "operator",
        farmName: account.farmName,
        phone: "01712345678",
        district: "Dhaka",
        address: "Demo account for KrishiHaat testing",
      },
    },
  ).exec();
}

async function seedData(): Promise<void> {
  const config = loadEnv();
  const parsedCredentials = seedCredentialsSchema.safeParse(process.env);
  if (!parsedCredentials.success) {
    const details = parsedCredentials.error.issues
      .map((issue) => `${issue.path.join(".") || "credentials"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Seed account credentials are invalid (${details})`);
  }
  if (
    config.NODE_ENV === "production" &&
    process.env.SEED_CONFIRMATION !== "SEED_DEMO_DATA"
  ) {
    throw new Error(
      "Production seeding requires SEED_CONFIRMATION=SEED_DEMO_DATA",
    );
  }
  const databaseName = process.env.SEED_DATABASE_NAME?.trim() || "krishihaat";
  if (!/^krishihaat(?:_[a-z0-9_]{1,50})?$/i.test(databaseName)) {
    throw new Error(
      "SEED_DATABASE_NAME must be krishihaat or a krishihaat_-prefixed test database name",
    );
  }

  const credentials = parsedCredentials.data;
  const accounts: Record<"admin" | "operatorA" | "operatorB" | "buyer", SeedAccount> = {
    admin: {
      email: credentials.SEED_ADMIN_EMAIL,
      password: credentials.SEED_ADMIN_PASSWORD,
      name: "KrishiHaat Demo Admin",
      role: "admin",
      farmName: null,
    },
    operatorA: {
      email: credentials.SEED_OPERATOR_A_EMAIL,
      password: credentials.SEED_OPERATOR_A_PASSWORD,
      name: "Demo Operator A",
      role: "operator",
      farmName: "Demo Barind Growers",
    },
    operatorB: {
      email: credentials.SEED_OPERATOR_B_EMAIL,
      password: credentials.SEED_OPERATOR_B_PASSWORD,
      name: "Demo Operator B",
      role: "operator",
      farmName: "Demo Riverbend Cooperative",
    },
    buyer: {
      email: credentials.SEED_BUYER_EMAIL,
      password: credentials.SEED_BUYER_PASSWORD,
      name: "KrishiHaat Demo Buyer",
      role: "user",
      farmName: null,
    },
  };
  const accountEmails = Object.fromEntries(
    Object.entries(accounts).map(([key, account]) => [key, account.email.toLowerCase()]),
  );
  const image = new URL("/images/harvest-hero.webp", config.CLIENT_URL).toString();

  await connectDb(config.MONGODB_URI, { databaseName });
  try {
    await connectMongoClient(config.MONGODB_URI, databaseName);
    const auth = createAuth(config, getAuthDb(), getMongoClient());
    await Promise.all([
      User.init(),
      Crop.init(),
      Batch.init(),
      Order.init(),
      Payment.init(),
    ]);

    for (const account of Object.values(accounts)) {
      await ensureAccount(auth, account, config.CLIENT_URL, config.BETTER_AUTH_URL);
    }

    const cropIds = new Map<string, Types.ObjectId>();
    for (const crop of crops) {
      const _id = stableObjectId(`crop:${crop.key}`);
      cropIds.set(crop.key, _id);
      await Crop.updateOne(
        { _id },
        {
          $set: {
            name: crop.name,
            category: crop.category,
            image,
            season: crop.season,
            description: crop.description,
            isActive: true,
          },
        },
        { upsert: true, runValidators: true },
      ).exec();
    }

    const batchIds = new Map<string, Types.ObjectId>();
    for (const batch of batches) {
      const crop = crops.find((candidate) => candidate.key === batch.crop);
      const cropId = cropIds.get(batch.crop);
      if (!crop || !cropId) {
        throw new Error(`Seed batch ${batch.key} references an unknown crop`);
      }
      const operator = batch.operator === "a" ? accounts.operatorA : accounts.operatorB;
      const _id = stableObjectId(`batch:${batch.key}`);
      batchIds.set(batch.key, _id);
      await Batch.updateOne(
        { _id },
        {
          $set: {
            cropId,
            cropName: crop.name,
            category: crop.category,
            title: batch.title,
            description: `Demo seed listing. Use this batch to test marketplace journeys; it is not a live grower offer.`,
            image,
            district: batch.district,
            harvestDate: daysFromNow(45),
            totalKg: batch.totalKg,
            availableKg: batch.availableKg,
            pricePerKg: batch.pricePerKg,
            minOrderKg: 1,
            deliveryCharge: 35,
            status: batch.status,
            operatorEmail: operator.email.toLowerCase(),
            operatorName: operator.name,
            farmName: operator.farmName,
          },
        },
        { upsert: true, runValidators: true },
      ).exec();
    }

    const batchByKey = new Map<string, BatchSeed>(batches.map((batch) => [batch.key, batch]));
    for (const fixture of orderFixtures) {
      const batch = batchByKey.get(fixture.batch);
      const batchId = batchIds.get(fixture.batch);
      if (!batch || !batchId) {
        throw new Error(`Seed order ${fixture.key} references an unknown batch`);
      }
      const crop = crops.find((candidate) => candidate.key === batch.crop);
      const operator = batch.operator === "a" ? accounts.operatorA : accounts.operatorB;
      if (!crop) {
        throw new Error(`Seed batch ${batch.key} references an unknown crop`);
      }
      const orderId = stableObjectId(`order:${fixture.key}`);
      const tranId = `SEED-${fixture.key.toUpperCase().replaceAll("-", "_")}`;
      const totalAmount = fixture.quantityKg * batch.pricePerKg + 35;
      const createdAt = daysFromNow(-fixture.daysAgo);

      await Order.updateOne(
        { _id: orderId },
        {
          $set: {
            batchId,
            batchTitle: batch.title,
            cropName: crop.name,
            image,
            harvestDate: daysFromNow(45),
            operatorEmail: operator.email.toLowerCase(),
            farmName: operator.farmName,
            buyerName: accounts.buyer.name,
            buyerEmail: accountEmails.buyer,
            buyerPhone: "01712345678",
            deliveryAddress: "Demo buyer address, Dhaka",
            deliveryDistrict: "Dhaka",
            quantityKg: fixture.quantityKg,
            pricePerKg: batch.pricePerKg,
            deliveryCharge: 35,
            totalAmount,
            status: fixture.status,
            paymentStatus: fixture.paymentStatus,
            isTestFixture: true,
            tranId,
            createdAt,
          },
        },
        { upsert: true, runValidators: true },
      ).exec();

      await Payment.updateOne(
        { tranId },
        {
          $set: {
            orderId,
            batchId,
            tranId,
            valId: fixture.paymentResult === "VALID" ? `SEED-FIXTURE-${fixture.key}` : "",
            amount: totalAmount,
            currency: "BDT",
            status: fixture.paymentResult,
            isTestFixture: true,
            cardType: fixture.paymentResult === "VALID" ? "Demo fixture" : "Demo gateway result",
            buyerEmail: accountEmails.buyer,
            operatorEmail: operator.email.toLowerCase(),
            cropName: crop.name,
            createdAt,
          },
        },
        { upsert: true, runValidators: true },
      ).exec();
    }

    logger.info("KrishiHaat demo seed completed", {
      crops: crops.length,
      batches: batches.length,
      orders: orderFixtures.length,
      paymentRecords: orderFixtures.length,
      testAccounts: Object.fromEntries(
        Object.entries(accounts).map(([key, account]) => [key, account.email.toLowerCase()]),
      ),
      paymentNotice: "All seeded payment rows are fixtures, not real SSLCommerz transactions",
    });
  } finally {
    await disconnectDb();
    await disconnectMongoClient();
  }
}

seedData().catch((error: unknown) => {
  logger.error("KrishiHaat demo seed failed", {
    error: serializeError(error),
  });
  process.exitCode = 1;
});
