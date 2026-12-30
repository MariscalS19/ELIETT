import { z } from "zod";
import { createInsertSchema } from "drizzle-zod";
import { products, productVariants, productImages } from "@/backend/db/schema";

const baseProductSchema = createInsertSchema(products, {
  baseSku: (s) => s.trim().min(1, "Base SKU is required"),
  model: (s) => s.trim().min(1, "Model is required"),
  name: (s) => s.trim().min(1, "Name is required"),
  description: (s) => s.trim().min(1, "Description is required"),
  composition: (s) => s.trim().min(1, "Composition is required"),
  color: (s) => s.trim().min(1, "Color is required"),
  gdlPrice: (n) => n.gte(0, "GDL Price must be greater than or equal to 0"),
  foreignerPrice: (n) =>
    n.gte(0, "Foreigner Price must be greater than or equal to 0"),
}).omit({ id: true });

export const variantInputSchema = createInsertSchema(productVariants, {
  stock: (n) => n.gte(0, "Stock must be greater than or equal to 0"),
  sku: (s) => s.trim().min(1, "SKU is required"),
}).omit({ id: true, productId: true });

export const productImageRowSchema = createInsertSchema(productImages, {
  imageUrl: (s) => s.trim().min(1, "Image URL is required"),
  position: (n) => n.gte(1, "Position must be greater than or equal to 1"),
}).omit({ id: true, productId: true });

export const productImageInputSchema = productImageRowSchema
  .extend({
    id: z.number().optional(),
    file: z.custom<File>((val) => val instanceof File).optional(),
    previewUrl: z.string().optional(),
    fileName: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.imageUrl.startsWith("blob:") && !data.file) {
        return false;
      }
      return true;
    },
    {
      message: "New images (blob URLs) must include their uploaded file.",
      path: ["file"],
    },
  );

export const createProductSchema = baseProductSchema.extend({
  variants: z
    .array(variantInputSchema)
    .min(1, "At least one variant is required"),
  images: z
    .array(productImageInputSchema)
    .min(1, "At least one image is required"),
});

export const editProductSchema = createProductSchema.extend({
  id: z.number().int().positive(),
});
