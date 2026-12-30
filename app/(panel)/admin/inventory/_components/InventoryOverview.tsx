"use client";

import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import {
  deleteProductAction,
  toggleProductVisibility,
  editProductAction,
  createProductAction,
} from "@/backend/actions/productActions";
import ProductFormDrawer from "./ProductFormDrawer";
import ProductCard from "./ProductCard";
import styles from "./InventoryOverview.module.css";
import { LuPlus, LuTrash2 } from "react-icons/lu";
import type { ProductWithDetails } from "@/types";

type InventoryOverviewProps = {
  initialProducts: ProductWithDetails[];
};

type InventoryStatsProps = {
  totalProducts: number;
  published: number;
  hidden: number;
  totalStock: number;
};

function InventoryStats({
  totalProducts,
  published,
  hidden,
  totalStock,
}: InventoryStatsProps) {
  return (
    <div className={styles.summaryGrid}>
      <div className={styles.summaryCard}>
        <span>Total</span>
        <strong>{totalProducts}</strong>
      </div>
      <div className={styles.summaryCard}>
        <span>Published</span>
        <strong>{published}</strong>
      </div>
      <div className={styles.summaryCard}>
        <span>Hidden</span>
        <strong>{hidden}</strong>
      </div>
      <div className={styles.summaryCard}>
        <span>Stock</span>
        <strong>{totalStock}</strong>
      </div>
    </div>
  );
}

export default function InventoryOverview({
  initialProducts,
}: InventoryOverviewProps) {
  const [products, setProducts] =
    useState<ProductWithDetails[]>(initialProducts);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [inventoryError, setInventoryError] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] =
    useState<ProductWithDetails | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;

    if (deleteCandidate && !dialog.open) {
      dialog.showModal();
    } else if (!deleteCandidate && dialog.open) {
      dialog.close();
    }
  }, [deleteCandidate]);

  const stats = useMemo(() => {
    const published = products.filter((p) => p.isPublic).length;
    const totalStock = products.reduce((sum, product) => {
      return (
        sum +
        product.variants.reduce((invSum, variant) => invSum + variant.stock, 0)
      );
    }, 0);

    return {
      published,
      totalStock,
      hidden: products.length - published,
    };
  }, [products]);

  const handleOpenCreate = () => {
    setSelectedProduct(null);
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (product: ProductWithDetails) => {
    setSelectedProduct(product);
    setIsDrawerOpen(true);
  };

  const handleSaveProduct = async (formData: FormData) => {
    const isEditing = Boolean(selectedProduct);
    const action = isEditing ? editProductAction : createProductAction;
    const result = await action(formData);

    if (!result.success) {
      throw new Error(result.error);
    }
    if (!result.product) {
      throw new Error(
        isEditing ? "The updated product was not returned." : "The created product was not returned.",
      );
    }

    const savedProduct = result.product;
    setProducts((prev) =>
      isEditing
        ? prev.map((p) => (p.id === savedProduct.id ? savedProduct : p))
        : [savedProduct, ...prev],
    );
  };

  const handleTogglePublic = async (productId: number, isPublic: boolean) => {
    const nextVisibility = !isPublic;
    setInventoryError(null);

    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, isPublic: nextVisibility } : p,
      ),
    );

    try {
      const result = await toggleProductVisibility(productId, nextVisibility);
      if (!result.success) throw new Error(result.error);
    } catch (error) {
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, isPublic } : p)),
      );
      setInventoryError(
        error instanceof Error && error.message
          ? error.message
          : "Could not change product visibility. Please try again.",
      );
      console.error("Error changing product visibility:", error);
    }
  };

  const executeDelete = useCallback(async (productId: number) => {
    let snapshot: ProductWithDetails[] = [];

    setProducts((prev) => {
      snapshot = prev;
      return prev.filter((p) => p.id !== productId);
    });

    try {
      const result = await deleteProductAction(productId);
      if (!result.success) throw new Error(result.error);
    } catch (error) {
      setProducts(snapshot);
      setInventoryError(
        error instanceof Error && error.message
          ? error.message
          : "Could not delete the product. Please try again.",
      );
      console.error("Error deleting product:", error);
    }
  }, []);

  const handleDelete = (productId: number) => {
    const target = products.find((p) => p.id === productId);
    setDeleteCandidate({
      id: productId,
      name: target?.name ?? "this product",
    });
  };

  return (
    <>
      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>Inventory</p>
            <h2>Active Products</h2>
          </div>

          <button
            type="button"
            className={styles.addButton}
            onClick={handleOpenCreate}
          >
            <LuPlus />
            Add product
          </button>
        </div>

        {inventoryError && (
          <div className={styles.errorBanner} role="alert">
            <span>{inventoryError}</span>
            <button
              type="button"
              onClick={() => setInventoryError(null)}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        <InventoryStats
          totalProducts={products.length}
          published={stats.published}
          hidden={stats.hidden}
          totalStock={stats.totalStock}
        />

        <div className={styles.productGrid}>
          {products.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              onEdit={handleOpenEdit}
              onToggleVisibility={handleTogglePublic}
              onDelete={handleDelete}
              priority={index === 0}
            />
          ))}
        </div>
      </section>

      <ProductFormDrawer
        isOpen={isDrawerOpen}
        product={selectedProduct}
        onClose={() => setIsDrawerOpen(false)}
        onSave={handleSaveProduct}
      />

      <dialog
        ref={deleteDialogRef}
        className={styles.deleteDialog}
        aria-labelledby="delete-product-title"
        aria-describedby="delete-product-description"
        onClose={() => setDeleteCandidate(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setDeleteCandidate(null);
          }
        }}
      >
        {deleteCandidate && (
          <div className={styles.deleteDialogContent}>
            <div className={styles.deleteIcon} aria-hidden="true">
              <LuTrash2 />
            </div>
            <p className={styles.deleteEyebrow}>Delete product</p>
            <h2 id="delete-product-title">
              Delete &ldquo;{deleteCandidate.name}&rdquo;?
            </h2>
            <p
              id="delete-product-description"
              className={styles.deleteDescription}
            >
              This action cannot be undone.
            </p>
            <div className={styles.deleteActions}>
              <button
                type="button"
                className={styles.cancelDeleteButton}
                autoFocus
                onClick={() => setDeleteCandidate(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={styles.confirmDeleteButton}
                onClick={() => {
                  const productId = deleteCandidate.id;
                  setDeleteCandidate(null);
                  setInventoryError(null);
                  void executeDelete(productId);
                }}
              >
                Delete product
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
