"use strict";

/**
 * count stock controller
 */

const { createCoreController } = require("@strapi/strapi").factories;
const { Mutex } = require("async-mutex");

const mutex = new Mutex();
module.exports = createCoreController(
  "api::warehouse-destination.warehouse-destination",
  ({ strapi }) => ({
    async countStock(ctx) {
      const poItems = await strapi.entityService.count(
        "api::purchase-orders-item.purchase-orders-item",
        ctx.query
      );

      ctx.body = poItems;
      return poItems;
    },

    async changeStockLocation(ctx) {
      return mutex.runExclusive(async () => {
        try {
          const warehouseStock = await strapi.entityService.findMany(
            "api::purchase-orders-item.purchase-orders-item",
            {
              filters: {
                warehouse_destination: {
                  id: {
                    $eq: 957,
                  },
                },
              },
              populate: {
                warehouse_destination: {
                  fields: ["id", "name"],
                },
              },
            }
          );

          for (let i = 0; i < warehouseStock.length; i++) {
            const el = warehouseStock[i];
            const res = await strapi.entityService.update(
              "api::purchase-orders-item.purchase-orders-item",
              el.id,
              {
                data: {
                  warehouse_destination: 955,
                },
              }
            );
          }
          ctx.body = warehouseStock;
        } catch (error) {
          console.log("🔥💸🌏:::::>>>>", error);
        }
      });
    },
  })
);
