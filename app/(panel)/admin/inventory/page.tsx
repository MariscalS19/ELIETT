import InventoryOverview from "./_components/InventoryOverview";
import { getAdminProducts } from "@/backend/db";

export default async function InventoryPage() {
  const products = await getAdminProducts();

  return <InventoryOverview initialProducts={products} />;
}
