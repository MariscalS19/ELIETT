import type { productImageInputSchema } from "@/backend/validations";
import { z } from "zod";
import { uploadProductImageFile } from "./fileHelper";

type ParsedImageInput = z.infer<typeof productImageInputSchema>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Parses a FormData object containing product data and matches uploaded files
 * with images that contain temporary blob URLs.
 */
export async function parseProductFormData(
  formData: FormData,
): Promise<unknown> {
  const payloadRaw = formData.get("payload");

  if (!(payloadRaw instanceof File) && typeof payloadRaw !== "string") {
    throw new Error("Missing product payload.");
  }

  const payload: unknown = JSON.parse(
    typeof payloadRaw === "string" ? payloadRaw : await payloadRaw.text(),
  );

  if (!isRecord(payload)) {
    throw new Error("Invalid product payload.");
  }

  const uploadedFiles = formData.getAll("images");
  const productImages = Array.isArray(payload.images) ? payload.images : [];
  let fileIndex = 0;

  const normalizedImages = productImages.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error("Invalid product image.");
    }

    const imageUrl = entry.imageUrl;
    const isNewImage =
      typeof imageUrl === "string" && imageUrl.startsWith("blob:");

    if (!isNewImage) {
      return {
        ...entry,
        position: entry.position ?? index + 1,
      };
    }

    const uploadedFile = uploadedFiles[fileIndex++];
    if (!(uploadedFile instanceof File)) {
      throw new Error("Missing uploaded file for a new product image.");
    }

    return {
      ...entry,
      file: uploadedFile,
      position: entry.position ?? index + 1,
    };
  });

  if (fileIndex !== uploadedFiles.length) {
    throw new Error("Unexpected uploaded product image file.");
  }

  return {
    ...payload,
    images: normalizedImages,
  };
}

/**
 * Iterates through validated product images, uploads any pending `file` to storage,
 * and leaves only the final `imageUrl` and `position` ready for Drizzle/DB.
 */
export async function processImagesForStorage(
  images: ParsedImageInput[] = [],
): Promise<Array<{ imageUrl: string; position: number; id?: number }>> {
  return Promise.all(
    images.map(async (image, index) => {
      let finalUrl = image.imageUrl;

      if (image.file instanceof File) {
        finalUrl = await uploadProductImageFile(image.file);
      }

      return {
        id: image.id,
        imageUrl: finalUrl,
        position: image.position ?? index + 1,
      };
    }),
  );
}
