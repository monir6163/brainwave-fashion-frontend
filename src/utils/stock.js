/**
 * Returns the available stock for a product.
 * - If the product has variants => sum of all variant stock
 * - Otherwise => product-level `stock`
 * - Returns `null` when stock is not tracked (treated as available)
 */
export const getAvailableStock = (product) => {
  if (!product) return null;

  if (Array.isArray(product?.variants) && product.variants.length > 0) {
    return product.variants.reduce(
      (sum, v) => sum + (Number(v?.stock) || 0),
      0,
    );
  }

  const stock = product?.stock;
  if (stock === undefined || stock === null || stock === "") return null;
  return Number(stock) || 0;
};

/** true when the product (all variants) is out of stock */
export const isProductOutOfStock = (product) => {
  const stock = getAvailableStock(product);
  return stock !== null && stock <= 0;
};
