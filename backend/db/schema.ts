import {
  boolean,
  decimal,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

export const users = mysqlTable(
  "users",
  {
    id: int("id", { unsigned: true }).autoincrement().primaryKey(),
    username: varchar("username", { length: 100 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  },
  (table) => [uniqueIndex("users_username_unique").on(table.username)],
);

export const products = mysqlTable(
  "products",
  {
    id: int("id", { unsigned: true }).autoincrement().primaryKey(),
    baseSku: varchar("base_sku", { length: 100 }).notNull(),
    model: varchar("model", { length: 150 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description").notNull(),
    composition: varchar("composition", { length: 255 }).notNull(),
    color: varchar("color", { length: 100 }).notNull(),
    isPublic: boolean("is_public").notNull().default(true),
    gdlPrice: decimal("gdl_price", {
      precision: 10,
      scale: 2,
      mode: "number",
    }).notNull(),
    foreignerPrice: decimal("foreigner_price", {
      precision: 10,
      scale: 2,
      mode: "number",
    }).notNull(),
  },
  (table) => [uniqueIndex("products_base_sku_unique").on(table.baseSku)],
);

export const productVariants = mysqlTable(
  "product_variants",
  {
    id: int("id", { unsigned: true }).autoincrement().primaryKey(),
    productId: int("product_id", { unsigned: true })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: mysqlEnum("size", ["S", "M", "L"]).notNull(),
    stock: int("stock", { unsigned: true }).notNull().default(0),
    sku: varchar("sku", { length: 120 }).notNull(),
  },
  (table) => [
    uniqueIndex("product_variants_sku_unique").on(table.sku),
    uniqueIndex("product_variants_product_size_unique").on(
      table.productId,
      table.size,
    ),
  ],
);

export const productImages = mysqlTable("product_images", {
  id: int("id", { unsigned: true }).autoincrement().primaryKey(),
  productId: int("product_id", { unsigned: true })
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  imageUrl: varchar("image_url", { length: 2048 }).notNull(),
  position: int("position", { unsigned: true }).notNull().default(1),
});

export const productRelations = relations(products, ({ many }) => ({
  variants: many(productVariants),
  images: many(productImages),
}));

export const productVariantRelations = relations(
  productVariants,
  ({ one }) => ({
    product: one(products, {
      fields: [productVariants.productId],
      references: [products.id],
    }),
  }),
);

export const productImageRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export type User = typeof users.$inferSelect;

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;

export type ProductVariant = typeof productVariants.$inferSelect;
export type NewProductVariant = typeof productVariants.$inferInsert;
export type NewProductVariantInput = Omit<NewProductVariant, "productId">;

export type ProductImage = typeof productImages.$inferSelect;
export type NewProductImage = typeof productImages.$inferInsert;
export type NewProductImageInput = Omit<NewProductImage, "productId"> & {
  file?: File;
  previewUrl?: string;
  fileName?: string;
};

export type ProductWithDetails = Product & {
  variants: ProductVariant[];
  images: ProductImage[];
};

export type NewProductWithDetails = NewProduct & {
  variants: NewProductVariantInput[];
  images: NewProductImageInput[];
};
