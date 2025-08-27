"use strict";

/**
 * failed-product controller
 */

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController(
  "api::failed-product.failed-product",
  ({ strapi }) => ({
    async deleteAll(ctx) {
      const failedProducts = await strapi.entityService.findMany(
        "api::failed-product.failed-product"
      );
      for (let i = 0; i < failedProducts.length; i++) {
        const el = failedProducts[i];
        const res = await strapi
          .service("api::failed-product.failed-product")
          .delete(el.id);
      }
      ctx.body = failedProducts;
    },
  })
);
