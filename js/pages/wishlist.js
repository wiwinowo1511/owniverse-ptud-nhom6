window.OwniverseWishlist = {
  async getIds() {
    const data = await apiRequest(
      "/api/users/me/wishlist",
      { auth: true }
    );

    if (!Array.isArray(data.productIds)) {
      throw new Error("Dữ liệu yêu thích không hợp lệ.");
    }

    return data.productIds.map(Number);
  },

  async add(productId) {
    return apiRequest(
      `/api/users/me/wishlist/${Number(productId)}`,
      {
        method: "POST",
        auth: true
      }
    );
  },

  async remove(productId) {
    return apiRequest(
      `/api/users/me/wishlist/${Number(productId)}`,
      {
        method: "DELETE",
        auth: true
      }
    );
  }
};