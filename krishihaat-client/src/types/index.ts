/**
 * Shared API contract types mirroring API_SPEC.md (v1.1).
 * Field names match the server responses exactly — do not rename.
 */

import type {
  BatchStatus,
  CropCategory,
  OrderStatus,
  PaymentResult,
  PaymentStatus,
  Role,
} from "@/lib/constants";
import type { District } from "@/lib/districts";

/* ------------------------------ Envelopes ------------------------------- */

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorPayload {
  success: false;
  message: string;
  errors?: FieldError[];
}

export interface ApiMessageResponse {
  success: true;
  message: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/* -------------------------------- Users --------------------------------- */

/** Better Auth session user (uses Better Auth's `id`). */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: Role | string;
  phone?: string | null;
  district?: District | string | null;
  address?: string | null;
  farmName?: string | null;
  isVerified?: boolean;
  emailVerified?: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

/** `UserSafe` returned by `/api/users/me` and admin endpoints (`_id`). */
export interface UserSafe {
  _id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  phone: string | null;
  district: District | null;
  address: string | null;
  farmName: string | null;
  isVerified: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserMeResponse {
  success: true;
  user: UserSafe;
}

export interface AdminUsersResponse extends PaginationMeta {
  success: true;
  users: UserSafe[];
}

/* -------------------------------- Crops --------------------------------- */

export interface CropView {
  _id: string;
  name: string;
  category: CropCategory;
  image: string;
  season: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCropView extends CropView {
  batchCount: number;
}

export interface CropsResponse {
  success: true;
  crops: CropView[];
}

export interface AdminCropsResponse {
  success: true;
  crops: AdminCropView[];
}

export interface CropResponse {
  success: true;
  crop: CropView;
}

/* ------------------------------- Batches -------------------------------- */

export type BatchOrderClosedReason = "not_open" | "harvest_passed" | "sold_out";

export interface BatchView {
  _id: string;
  cropId: string;
  cropName: string;
  category: CropCategory;
  title: string;
  description: string;
  image: string;
  district: District;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  minOrderKg: number;
  pricePerKg: number;
  deliveryCharge: number;
  status: BatchStatus;
  operatorName: string;
  farmName: string;
  /** Present only on operator-own and admin responses. */
  operatorEmail?: string;
  createdAt: string;
  updatedAt: string;
  soldKg: number;
  soldOut: boolean;
  orderable: boolean;
  orderClosedReason: BatchOrderClosedReason | null;
}

export interface PublicBatchListResponse extends PaginationMeta {
  success: true;
  batches: BatchView[];
}

export interface BatchDetailResponse {
  success: true;
  batch: BatchView;
}

export interface BatchResponse {
  success: true;
  batch: BatchView;
}

export interface BatchStatusUpdateResponse {
  success: true;
  batch: BatchView;
  ordersUpdated: number;
}

export interface OperatorBatchesResponse extends PaginationMeta {
  success: true;
  batches: BatchView[];
}

export interface AdminBatchesResponse extends PaginationMeta {
  success: true;
  batches: BatchView[];
}

export interface BatchOrdersBatch {
  _id: string;
  title: string;
  cropName: string;
  image: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  pricePerKg: number;
  status: BatchStatus;
}

export interface BatchOrdersSummary {
  totalOrders: number;
  totalKgSold: number;
  kgLeft: number;
  revenue: number;
}

export interface BatchOrdersResponse {
  success: true;
  batch: BatchOrdersBatch;
  summary: BatchOrdersSummary;
  orders: OrderOperatorView[];
}

/* -------------------------------- Orders -------------------------------- */

export interface OrderBuyerView {
  _id: string;
  batchId: string;
  batchTitle: string;
  cropName: string;
  image: string;
  harvestDate: string;
  farmName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryDistrict: District;
  quantityKg: number;
  pricePerKg: number;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  isTestFixture: boolean;
  tranId: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderOperatorView {
  _id: string;
  batchId: string;
  buyerName: string;
  buyerPhone: string;
  deliveryDistrict: District;
  deliveryAddress: string;
  quantityKg: number;
  pricePerKg: number;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  isTestFixture: boolean;
  tranId: string;
  createdAt: string;
}

export interface CreateOrderResponse {
  success: true;
  orderId: string;
  tranId: string;
  totalAmount: number;
  gatewayUrl: string;
}

export interface OrderDetailResponse {
  success: true;
  order: OrderBuyerView;
}

export interface BuyerOrdersResponse extends PaginationMeta {
  success: true;
  orders: OrderBuyerView[];
}

export interface BuyerStatsResponse {
  success: true;
  totalOrders: number;
  activeOrders: number;
  totalKgPurchased: number;
  totalSpent: number;
}

/* ------------------------------- Payments ------------------------------- */

export interface PaymentBuyerView {
  _id: string;
  orderId: string;
  batchId: string;
  tranId: string;
  amount: number;
  currency: string;
  status: PaymentResult;
  isTestFixture: boolean;
  cardType: string;
  cropName: string;
  createdAt: string;
}

export interface PaymentAdminView extends PaymentBuyerView {
  valId: string;
  buyerEmail: string;
  operatorEmail: string;
  updatedAt: string;
}

export interface BuyerPaymentsResponse extends PaginationMeta {
  success: true;
  payments: PaymentBuyerView[];
}

export interface AdminPaymentsResponse extends PaginationMeta {
  success: true;
  payments: PaymentAdminView[];
  totalValidRevenue: number;
}

/* ------------------------------ Dashboards ------------------------------ */

export interface OperatorStatsResponse {
  success: true;
  totalBatches: number;
  openBatches: number;
  totalKgSold: number;
  totalRevenue: number;
}

export interface CategoryRevenue {
  category: CropCategory;
  revenue: number;
}

export interface AdminStatsResponse {
  success: true;
  totalUsers: number;
  totalOperators: number;
  pendingOperators: number;
  totalBatches: number;
  totalRevenue: number;
  revenueByCategory: CategoryRevenue[];
}

/* ---------------------------------- AI ---------------------------------- */

export interface AiChatResponse {
  success: true;
  reply: string;
}

/* --------------------------- Request payloads --------------------------- */

export interface CreateBatchPayload {
  cropId: string;
  title: string;
  description: string;
  image: string;
  district: District;
  harvestDate: string;
  totalKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
}

export type UpdateBatchPayload = Partial<CreateBatchPayload>;

export interface BatchStatusPayload {
  status: "dispatched" | "delivered" | "cancelled";
}

export interface CreateOrderPayload {
  batchId: string;
  quantityKg: number;
  buyerPhone: string;
  deliveryDistrict: District;
  deliveryAddress: string;
}

export interface CreateCropPayload {
  name: string;
  category: CropCategory;
  image: string;
  season: string;
  description: string;
  isActive?: boolean;
}

export type UpdateCropPayload = Partial<CreateCropPayload>;

export interface UpdateProfilePayload {
  name?: string;
  image?: string;
  phone?: string;
  district?: District | "";
  address?: string;
  farmName?: string;
}

export interface VerifyOperatorPayload {
  isVerified: boolean;
}
