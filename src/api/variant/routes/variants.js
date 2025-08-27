"use strict";

/**
 * variants router
 */

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/variantsJSON",
      handler: "variant.variantsJSON",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/deleteVariants",
      handler: "variant.deleteVariants",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/updateVariantFromJson",
      handler: "variant.updateVariantFromJson",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/checkVariantsForOWPO",
      handler: "variant.checkVariantsForOWPO",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/runMigration",
      handler: "variant.runMigration",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getDuplicatedBarcodeVariantData",
      handler: "variant.getDuplicatedBarcodeVariantData",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getDuplicatedSkuVariantData",
      handler: "variant.getDuplicatedSkuVariantData",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/createVSQ-variant-updation",
      handler: "variant.createVSQWithVariantUpdation",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getStockBeforeAdjustment",
      handler: "variant.getStockBeforeAdjustment",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/correctStockNotAdjustedWithCountingGroup",
      handler: "variant.correctStockNotAdjustedWithCountingGroup",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getStock",
      handler: "variant.getStock",
      config: {
        policies: [],
      },
    },
  ],
};
