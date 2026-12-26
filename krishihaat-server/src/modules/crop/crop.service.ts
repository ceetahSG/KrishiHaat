import { Types } from "mongoose";
import { AppError } from "../../lib/errors.js";
import { Batch } from "../batch/batch.model.js";
import { Crop, type Crop as CropData } from "./crop.model.js";
import type { CropCreateInput, CropUpdateInput } from "./crop.schemas.js";

export interface CropView {
  _id: string;
  name: string;
  category: CropData["category"];
  image: string;
  season: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

function toCropView(crop: CropData & { _id: Types.ObjectId }): CropView {
  return {
    _id: crop._id.toString(),
    name: crop.name,
    category: crop.category,
    image: crop.image,
    season: crop.season,
    description: crop.description,
    isActive: crop.isActive,
    createdAt: crop.createdAt.toISOString(),
    updatedAt: crop.updatedAt.toISOString(),
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

async function ensureUniqueName(name: string, excludedId?: Types.ObjectId): Promise<void> {
  const query: { name: string; _id?: { $ne: Types.ObjectId } } = { name };
  if (excludedId) {
    query._id = { $ne: excludedId };
  }

  const existingCrop = await Crop.findOne(query)
    .collation({ locale: "en", strength: 2 })
    .select("_id")
    .lean()
    .exec();
  if (existingCrop) {
    throw new AppError(409, "A crop with this name already exists");
  }
}

export async function listActiveCrops(): Promise<CropView[]> {
  const crops = await Crop.find({ isActive: true }).sort({ name: 1, _id: 1 }).lean().exec();
  return crops.map((crop) => toCropView(crop));
}

export async function listAdminCrops(): Promise<Array<CropView & { batchCount: number }>> {
  const [crops, counts] = await Promise.all([
    Crop.find().sort({ category: 1, name: 1, _id: 1 }).lean().exec(),
    Batch.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $group: { _id: "$cropId", count: { $sum: 1 } } },
    ]).exec(),
  ]);
  const countByCropId = new Map(counts.map(({ _id, count }) => [_id.toString(), count]));

  return crops.map((crop) => ({
    ...toCropView(crop),
    batchCount: countByCropId.get(crop._id.toString()) ?? 0,
  }));
}

export async function createCrop(input: CropCreateInput): Promise<CropView> {
  await ensureUniqueName(input.name);
  try {
    const crop = await Crop.create(input);
    return toCropView(crop);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(409, "A crop with this name already exists");
    }
    throw error;
  }
}

export async function updateCrop(
  id: string,
  input: CropUpdateInput,
): Promise<CropView> {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "Crop not found");
  }
  const objectId = new Types.ObjectId(id);
  if (input.name !== undefined) {
    await ensureUniqueName(input.name, objectId);
  }

  try {
    const crop = await Crop.findByIdAndUpdate(objectId, { $set: input }, {
      returnDocument: "after",
      runValidators: true,
    })
      .lean()
      .exec();
    if (!crop) {
      throw new AppError(404, "Crop not found");
    }
    return toCropView(crop);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(409, "A crop with this name already exists");
    }
    throw error;
  }
}

export async function deleteCrop(id: string): Promise<void> {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "Crop not found");
  }
  const objectId = new Types.ObjectId(id);
  const crop = await Crop.findById(objectId).select("_id").lean().exec();
  if (!crop) {
    throw new AppError(404, "Crop not found");
  }

  const batchCount = await Batch.countDocuments({ cropId: objectId }).exec();
  if (batchCount > 0) {
    throw new AppError(
      409,
      `Crop is used by ${batchCount} batch${batchCount === 1 ? "" : "es"}. Deactivate it instead.`,
    );
  }

  const result = await Crop.deleteOne({ _id: objectId }).exec();
  if (result.deletedCount === 0) {
    throw new AppError(404, "Crop not found");
  }
}
