"use strict";

/**
 * Stock Count controller
 */

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController(
  "api::purchase-orders-item.purchase-orders-item",
  ({ strapi }) => ({
    async count(ctx) {
      try {
        // @ts-ignore
        const purchaseOrdersItemQuery = strapi.service(
          "api::purchase-orders-item.purchase-orders-item"
        );
        const { results } = await purchaseOrdersItemQuery.find({
          _limit: -1, // To get all records
          populate: {
            variant: {
              populate: "*",
            },
          },
        });

        const groupedResult = results.reduce((acc, item) => {
          const variantId = item.variant ? item.variant.id : null;
          if (variantId) {
            acc[variantId] = (acc[variantId] || 0) + 1;
          }
          return acc;
        }, {});

        
        ctx.body = groupedResult;
        return ctx.body;
      } catch (error) {
        console.error("Error during aggregation:", error);
        ctx.send({ error: error }, 500);
      }
    },
  })
);
