let wishlistUsesCatalogIds;
let wishlistApiProducts;

async function getWishlistResponse() {
  const data = await apiRequest(
    "/api/users/me/wishlist",
    { auth: true }
  );

  if (!Array.isArray(data.productIds)) {
    throw new Error("Dữ liệu yêu thích không hợp lệ.");
  }

  wishlistUsesCatalogIds = data.productIdFormat === "catalog";
  return data;
}

async function getWishlistApiProducts() {
  if (!wishlistApiProducts) {
    wishlistApiProducts = apiRequest("/api/products").then(products => {
      if (!Array.isArray(products)) {
        throw new Error("Danh sách sản phẩm không hợp lệ.");
      }

      return products;
    }).catch(error => {
      wishlistApiProducts = null;
      throw error;
    });
  }

  return wishlistApiProducts;
}

function getCatalogProduct(productId) {
  const id = Number(productId);
  const product = Number.isSafeInteger(id) ? getProductById(id) : null;

  if (!product) {
    throw new Error("Sản phẩm không tồn tại trong catalog.");
  }

  return product;
}

function getCatalogProductId(apiProduct) {
  const product = PRODUCTS.find(item =>
    normalizeText(item.name) === normalizeText(apiProduct.name)
  );

  if (!product) {
    throw new Error(`Không tìm thấy sản phẩm "${apiProduct.name}" trong catalog.`);
  }

  return product.id;
}

function getWishlistApiProductId(catalogProduct, apiProducts) {
  const matches = apiProducts.filter(product =>
    normalizeText(product.name) === normalizeText(catalogProduct.name)
  );

  if (matches.length !== 1 || !Number.isSafeInteger(Number(matches[0]?.id))) {
    throw new Error(`Không thể xác định ID database cho "${catalogProduct.name}".`);
  }

  return Number(matches[0].id);
}

async function toWishlistApiProductId(productId) {
  const catalogProduct = getCatalogProduct(productId);

  if (wishlistUsesCatalogIds === undefined) {
    await getWishlistResponse();
  }

  if (wishlistUsesCatalogIds) {
    return catalogProduct.id;
  }

  return getWishlistApiProductId(
    catalogProduct,
    await getWishlistApiProducts()
  );
}

window.OwniverseWishlist = {
  async getIds() {
    const data = await getWishlistResponse();
    const ids = data.productIds.map(Number);

    if (ids.some(id => !Number.isSafeInteger(id) || id <= 0)) {
      throw new Error("Dữ liệu yêu thích chứa ID không hợp lệ.");
    }

    if (wishlistUsesCatalogIds) {
      ids.forEach(getCatalogProduct);
      return ids;
    }

    const apiProducts = await getWishlistApiProducts();
    return ids.map(id => {
      const apiProduct = apiProducts.find(product => Number(product.id) === id);

      if (!apiProduct) {
        throw new Error(`Không tìm thấy sản phẩm database có ID ${id}.`);
      }

      return getCatalogProductId(apiProduct);
    });
  },

  async add(productId) {
    const apiProductId = await toWishlistApiProductId(productId);

    return apiRequest(
      `/api/users/me/wishlist/${apiProductId}`,
      {
        method: "POST",
        auth: true
      }
    );
  },

  async remove(productId) {
    const apiProductId = await toWishlistApiProductId(productId);

    return apiRequest(
      `/api/users/me/wishlist/${apiProductId}`,
      {
        method: "DELETE",
        auth: true
      }
    );
  }
};
