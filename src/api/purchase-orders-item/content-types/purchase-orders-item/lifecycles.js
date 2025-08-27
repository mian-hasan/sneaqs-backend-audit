const {
  adjustStockOverShopify,
} = require("../../../stock-log/controllers/stock-log");

module.exports = {
  // async afterCreate(event) {
  //   const { result, params } = event;

  //   const poItem = await strapi.entityService.findOne(
  //     "api::purchase-orders-item.purchase-orders-item",
  //     result.id,
  //     {
  //       populate: {
  //         purchase_order: {
  //           fields: ["status"],
  //         },
  //         warehouse_destination: {
  //           fields: ["id", "name"],
  //         },
  //         variant: {
  //           fields: ["id", "sku"],
  //           populate: {
  //             product: {
  //               fields: ["id", "name"],
  //             },
  //           },
  //         },
  //       },
  //     }
  //   );

  //   const triggersTrackingRes = await strapi.entityService.create(
  //     "api::tracking-trigger.tracking-trigger",
  //     {
  //       data: {
  //         payload: result,
  //         tiggered: "true",
  //         sku: poItem.variant.sku,
  //         publishedAt: new Date(),
  //       },
  //     }
  //   );

  //   if (poItem?.purchase_order?.status === "received") {
  //     try {
  //       const data = await adjustStockOverShopify({
  //         query: {
  //           sku: poItem.variant.sku,
  //           location: poItem.warehouse_destination.name,
  //           variant: poItem.variant.id,
  //           product: poItem.variant.product.id,
  //           productName: poItem.variant.product.name,
  //         },
  //       });

  //       await strapi.entityService.create(
  //         "api::stock-adjustment-log.stock-adjustment-log",
  //         {
  //           data: {
  //             purchase_orders_item_id: `${poItem.id}`,
  //             variant_id: `${poItem.variant.id}`,
  //             payload: {
  //               sku: poItem.variant.sku,
  //               location: poItem.warehouse_destination.name,
  //             },
  //             response: data,
  //             product_id: `${poItem.variant.product.id}`,
  //             reason: "Stock Adjusted Over Shopify",
  //             error: null,
  //             happenedAt: new Date(),
  //             publishedAt: new Date(),
  //           },
  //         }
  //       );
  //     } catch (error) {
  //       await strapi.entityService.create(
  //         "api::stock-adjustment-log.stock-adjustment-log",
  //         {
  //           data: {
  //             purchase_orders_item_id: `${poItem.id}`,
  //             variant_id: `${poItem.variant.id}`,
  //             payload: {
  //               sku: poItem.variant.sku,
  //               location: poItem.warehouse_destination.name,
  //             },
  //             response: null,
  //             product_id: `${poItem.variant.product.id}`,
  //             reason: "Failed to Adjust Stock Over Shopify",
  //             error: error,
  //             happenedAt: new Date(),
  //             publishedAt: new Date(),
  //           },
  //         }
  //       );

  //       console.log(error);
  //     }
  //   }
  // },
  
  async afterUpdate(event) {
    const { result, params } = event;

    const poItem = await strapi.entityService.findOne(
      "api::purchase-orders-item.purchase-orders-item",
      result.id,
      {
        populate: {
          purchase_order: {
            fields: ["status"],
          },
          warehouse_destination: {
            fields: ["id", "name"],
          },
          variant: {
            fields: ["id", "sku"],
            populate: {
              product: {
                fields: ["id", "name"],
              },
            },
          },
        },
      }
    );

    const triggersTrackingRes = await strapi.entityService.create(
      "api::tracking-trigger.tracking-trigger",
      {
        data: {
          payload: result,
          tiggered: "true",
          sku: poItem.variant.sku,
          publishedAt: new Date(),
        },
      }
    );

    if (poItem?.purchase_order?.status === "received") {
      try {
        const data = await adjustStockOverShopify({
          query: {
            sku: poItem.variant.sku,
            location: poItem.warehouse_destination.name,
            variant: poItem.variant.id,
            product: poItem.variant.product.id,
            productName: poItem.variant.product.name,
            source: "after update"
          },
        });

        await strapi.entityService.create(
          "api::stock-adjustment-log.stock-adjustment-log",
          {
            data: {
              purchase_orders_item_id: `${poItem.id}`,
              variant_id: `${poItem.variant.id}`,
              payload: {
                sku: poItem.variant.sku,
                location: poItem.warehouse_destination.name,
              },
              response: data,
              product_id: `${poItem.variant.product.id}`,
              reason: "Stock Adjusted Over Shopify",
              error: null,
              happenedAt: new Date(),
              publishedAt: new Date(),
            },
          }
        );
      } catch (error) {
        await strapi.entityService.create(
          "api::stock-adjustment-log.stock-adjustment-log",
          {
            data: {
              purchase_orders_item_id: `${poItem.id}`,
              variant_id: `${poItem.variant.id}`,
              payload: {
                sku: poItem.variant.sku,
                location: poItem.warehouse_destination.name,
              },
              response: null,
              product_id: `${poItem.variant.product.id}`,
              reason: "Failed to Adjust Stock Over Shopify",
              error: error,
              happenedAt: new Date(),
              publishedAt: new Date(),
            },
          }
        );

        console.log(error);
      }
    }
  },
};
