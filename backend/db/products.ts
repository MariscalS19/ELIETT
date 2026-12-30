import { and, asc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { db } from "./pool";
import {
  productImages,
  productVariants,
  products,
  type NewProductWithDetails,
  type ProductWithDetails,
} from "./schema";
import { deleteStoredFile } from "../helpers/fileHelper";

export async function getPublicProducts() {
  try {
    return await db.query.products.findMany({
      where: eq(products.isPublic, true),
      columns: {
        id: true,
        name: true,
        model: true,
        color: true,
        gdlPrice: true,
        foreignerPrice: true,
      },
      with: {
        variants: {
          columns: { stock: true },
        },
        images: {
          columns: { imageUrl: true, position: true },
          orderBy: [asc(productImages.position)],
        },
      },
    });
  } catch (error) {
    console.error("Error fetching public products:", error);
    throw error;
  }
}

export async function getAdminProducts() {
  return await db.query.products.findMany({
    with: {
      variants: true,
      images: {
        orderBy: [asc(productImages.position)],
      },
    },
  });
}

export const getCachedPublicProducts = unstable_cache(
  async () => getPublicProducts(),
  ["publicProducts"],
  {
    revalidate: 3600,
    tags: ["products"],
  },
);

export function getProductById(pId: number) {
  return db.query.products.findFirst({
    where: eq(products.id, pId),
    with: {
      variants: true,
      images: {
        orderBy: [asc(productImages.position)],
      },
    },
  });
}

export const getCachedProductById = (id: number) =>
  unstable_cache(async () => getProductById(id), [`productById-${id}`], {
    revalidate: 3600,
    tags: [`product-${id}`],
  })();

export async function createProduct(
  p: NewProductWithDetails,
): Promise<ProductWithDetails> {
  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(products)
      .values({
        baseSku: p.baseSku,
        model: p.model,
        name: p.name,
        description: p.description,
        composition: p.composition,
        color: p.color,
        isPublic: p.isPublic,
        gdlPrice: p.gdlPrice,
        foreignerPrice: p.foreignerPrice,
      })
      .$returningId();

    if (!created) {
      throw new Error("Product insert did not return an ID.");
    }

    const productId = created.id;

    if (p.variants.length > 0) {
      await tx.insert(productVariants).values(
        p.variants.map(({ size, stock, sku }) => ({
          productId,
          size,
          stock,
          sku,
        })),
      );
    }

    if (p.images.length > 0) {
      await tx.insert(productImages).values(
        p.images.map(({ imageUrl, position }) => ({
          productId,
          imageUrl,
          position,
        })),
      );
    }

    const product = await tx.query.products.findFirst({
      where: eq(products.id, productId),
      with: {
        variants: true,
        images: {
          orderBy: [asc(productImages.position)],
        },
      },
    });

    if (!product) {
      throw new Error(`Created product ${productId} could not be loaded.`);
    }

    return product;
  });
}

export async function updateProduct(
  p: NewProductWithDetails,
): Promise<ProductWithDetails> {
  if (p.id == null) {
    throw new Error("Product id is required for update.");
  }

  const productId = p.id;
  const incomingVariants = p.variants ?? [];
  const incomingImages = p.images ?? [];

  const { result, imagesToDelete } = await db.transaction(async (tx) => {
    await tx
      .update(products)
      .set({
        baseSku: p.baseSku,
        model: p.model,
        name: p.name,
        description: p.description,
        composition: p.composition,
        color: p.color,
        isPublic: p.isPublic,
        gdlPrice: p.gdlPrice,
        foreignerPrice: p.foreignerPrice,
      })
      .where(eq(products.id, productId));

    const sizes = incomingVariants.map((v) => v.size);
    if (sizes.length > 0) {
      await tx
        .delete(productVariants)
        .where(
          and(
            eq(productVariants.productId, productId),
            notInArray(productVariants.size, sizes),
          ),
        );
    } else {
      await tx
        .delete(productVariants)
        .where(eq(productVariants.productId, productId));
    }

    for (const v of incomingVariants) {
      await tx
        .insert(productVariants)
        .values({
          productId,
          size: v.size,
          stock: v.stock ?? 0,
          sku: v.sku,
        })
        .onDuplicateKeyUpdate({
          set: {
            stock: sql`VALUES(${productVariants.stock})`,
            sku: sql`VALUES(${productVariants.sku})`,
          },
        });
    }

    const currentImages = await tx
      .select()
      .from(productImages)
      .where(eq(productImages.productId, productId));

    const keptIds: number[] = [];
    const savedImages = [];

    for (const [index, img] of incomingImages.entries()) {
      const position = img.position ?? index + 1;

      if (typeof img.id === "number" && Number.isFinite(img.id)) {
        keptIds.push(img.id);
        await tx
          .update(productImages)
          .set({ imageUrl: img.imageUrl, position })
          .where(
            and(
              eq(productImages.productId, productId),
              eq(productImages.id, img.id),
            ),
          );
        savedImages.push({ ...img, id: img.id, productId, position });
      } else {
        const [inserted] = await tx
          .insert(productImages)
          .values({
            productId,
            imageUrl: img.imageUrl,
            position,
          })
          .$returningId();

        savedImages.push({
          ...img,
          id: inserted.id,
          productId,
          position,
        });
      }
    }

    const removedImages = currentImages.filter(
      (row) => !keptIds.includes(row.id),
    );

    if (removedImages.length > 0) {
      await tx.delete(productImages).where(
        and(
          eq(productImages.productId, productId),
          inArray(
            productImages.id,
            removedImages.map((r) => r.id),
          ),
        ),
      );
    }

    const [updatedProduct] = await tx
      .select()
      .from(products)
      .where(eq(products.id, productId));

    if (!updatedProduct) {
      throw new Error("Product not found or could not be updated.");
    }

    const updatedVariants = await tx
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, productId));

    return {
      result: {
        ...updatedProduct,
        variants: updatedVariants,
        images: savedImages,
      },
      imagesToDelete: removedImages.map((r) => r.imageUrl),
    };
  });

  await Promise.allSettled(imagesToDelete.map((url) => deleteStoredFile(url)));

  return result;
}

export async function updateProductVisibility(
  productId: number,
  isPublic: boolean,
): Promise<boolean> {
  const [result] = await db
    .update(products)
    .set({ isPublic })
    .where(eq(products.id, productId));

  return (result.affectedRows ?? 0) > 0;
}

export async function deleteProduct(productId: number): Promise<boolean> {
  const { deleted, imageUrls } = await db.transaction(async (tx) => {
    const images = await tx
      .select({ imageUrl: productImages.imageUrl })
      .from(productImages)
      .where(eq(productImages.productId, productId));

    const [result] = await tx
      .delete(products)
      .where(eq(products.id, productId));

    return {
      deleted: (result.affectedRows ?? 0) > 0,
      imageUrls: images.map((img) => img.imageUrl),
    };
  });

  if (!deleted) {
    return false;
  }

  await Promise.allSettled(imageUrls.map((url) => deleteStoredFile(url)));
  return true;
}
