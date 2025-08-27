"use strict";

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/get-shopify-data",
      handler: "shopify-config.getShopifyData",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getShopifyShopLocations",
      handler: "shopify-config.getShopifyShopLocations",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getProductVariantInventoryItem",
      handler: "shopify-config.getProductVariantInventoryItem",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/pushStockOverShopify",
      handler: "shopify-config.pushStockOverShopify",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/fetchProductFromStrapiAndCreateOrUpdateInShopify",
      handler: "shopify-config.fetchProductFromStrapiAndCreateOrUpdateInShopify",
      config: {
        policies: [],
      },
    },
  ],
};
