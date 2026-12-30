"use server";

import { revalidatePath, updateTag } from "next/cache";
import {
  createProduct,
  updateProduct,
  deleteProduct,
  updateProductVisibility,
} from "@/backend/db";
import { uploadProductImageFile } from "@/backend/helpers/fileHelper";
import {
  parseProductFormData,
  processImagesForStorage,
} from "@/backend/helpers/productParsers";
import {
  type NewProductWithDetails,
  type ProductWithDetails,
} from "@/backend/db/schema";
import { createProductSchema, editProductSchema } from "@/backend/validations";

type ActionResponse =
  | { success: true; product?: ProductWithDetails; message?: string }
  | { success: false; error: string };

/**
 * Validates, processes images and creates a new product in the database.
 */
export async function createProductAction(
  formData: NewProductWithDetails | FormData,
): Promise<ActionResponse> {
  const payload =
    formData instanceof FormData
      ? await parseProductFormData(formData)
      : formData;

  const validationResult = createProductSchema.safeParse(payload);
  if (!validationResult.success) {
    return {
      success: false,
      error:
        validationResult.error.issues[0]?.message ?? "Invalid product data.",
    };
  }

  const validatedData = validationResult.data;
  const normalizedImages = await processImagesForStorage(validatedData.images);

  const product = await createProduct({
    ...validatedData,
    images: normalizedImages,
  });

  if (!product) {
    return {
      success: false,
      error: "The product couldnt be created, please try again later",
    };
  }

  updateTag("products");
  revalidatePath("/admin/inventory");

  return { success: true, product, message: "Product created successfully." };
}

/**
 * Validates, processes images and updates an existing product in the database.
 */
export async function editProductAction(
  formData: NewProductWithDetails | FormData,
): Promise<ActionResponse> {
  const payload =
    formData instanceof FormData
      ? await parseProductFormData(formData)
      : formData;

  const validationResult = editProductSchema.safeParse(payload);
  if (!validationResult.success) {
    return {
      success: false,
      error:
        validationResult.error.issues[0]?.message ?? "Invalid product data.",
    };
  }

  const validatedData = validationResult.data;
  const normalizedImages = await processImagesForStorage(validatedData.images);

  const product = await updateProduct({
    ...validatedData,
    images: normalizedImages,
  });

  if (!product) {
    return {
      success: false,
      error: "The product couldnt be saved, please try again later",
    };
  }

  updateTag("products");
  updateTag(`product-${product.id}`);
  revalidatePath("/admin/inventory");

  return { success: true, product };
}

export async function toggleProductVisibility(
  productId: number,
  isPublic: boolean,
): Promise<ActionResponse> {
  const updated = await updateProductVisibility(productId, isPublic);
  if (!updated) {
    return {
      success: false,
      error: "Product not found or visibility could not be updated.",
    };
  }

  updateTag("products");
  updateTag(`product-${productId}`);
  revalidatePath("/admin/inventory");

  return {
    success: true,
    message: "Product visibility updated successfully.",
  };
}

export async function deleteProductAction(
  productId: number,
): Promise<ActionResponse> {
  const removed = await deleteProduct(productId);
  if (!removed) {
    return {
      success: false,
      error: "Product not found or could not be deleted.",
    };
  }

  updateTag("products");
  updateTag(`product-${productId}`);
  revalidatePath("/admin/inventory");

  return { success: true, message: "Product deleted successfully." };
}

export async function uploadProductImageAction(formData: FormData) {
  const file = formData.get("image");
  if (!(file instanceof File)) {
    return { success: false, error: "No image file was provided." };
  }

  try {
    const url = await uploadProductImageFile(file);
    return { success: true, url };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Image upload failed.";
    return { success: false, error: message };
  }
}
