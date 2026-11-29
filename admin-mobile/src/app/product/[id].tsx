import {
  useLocalSearchParams,
} from "expo-router";

import {
  ProductForm,
} from "@/components/product/ProductForm";

export default function EditProductScreen() {
  const { id } =
    useLocalSearchParams<{
      id: string;
    }>();

  const productId = Number(id);

  if (
    !Number.isInteger(productId) ||
    productId <= 0
  ) {
    return null;
  }

  return (
    <ProductForm
      productId={productId}
    />
  );
}
