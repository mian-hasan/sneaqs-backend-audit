// @ts-nocheck
const { default: axios } = require("axios");
const moment = require("moment");
const { makeStockLogs, getFormattedData } = require("../services/stock-log");
const { baseUrl, orderCreatedAtShopify } = require("../../../constants");

module.exports = {
  async adjustStockOverShopify(ctx) {
    console.log("Stock Adjust 1");
    const locationName = ctx.query.location;
    const sku = ctx.query.sku;
    const source = ctx.query.source;
    console.log("Stock Adjust 2", sku, locationName);
    if (!sku) return;
    // console.log("Stock Adjust 3");
    const strapiWarehouses = await strapi.entityService.findMany(
      "api::warehouse-destination.warehouse-destination",
      {
        filters: {
          name: {
            $eq: locationName,
          },
        },
      }
    );
    // console.log("Stock Adjust 4");
    const locationFound = strapiWarehouses[0]?.shopify_warehouse_id;
    // console.log("Stock Adjust 5");
    const { data: shopifyVariant } = await strapi
      .controller("api::shopify-config.shopify-config")
      .getInventoryItems({
        query: {
          params: `sku:"${sku}"`,
          locationId: locationFound,
        },
      });
    // console.log("Stock Adjust 6", JSON.stringify(shopifyVariant));
    if (shopifyVariant.inventoryItems.edges.length === 0) return;
    // console.log("Stock Adjust 7");

    const inventoryItemId = shopifyVariant.inventoryItems.edges[0].node.id;

    if (!shopifyVariant.inventoryItems.edges[0].node.inventoryLevel) {
      console.log(
        "inventoryItemId",
        inventoryItemId,
        "locationFound",
        locationFound
      );

      try {
        const inventoryActivationRes = await strapi
          .controller("api::shopify-config.shopify-config")
          .inventoryActivation({
            request: {
              body: {
                inventoryItemId: inventoryItemId,
                locationId: locationFound,
              },
            },
          });
      } catch (error) {
        ctx.body = error;
        return error;
      }
    }
    // console.log("Stock Adjust 8");
    const inventoryQuantity = String(
      shopifyVariant.inventoryItems.edges[0].node.inventoryLevel
        ? shopifyVariant.inventoryItems.edges[0].node.inventoryLevel.quantities
            .map((el) => el.quantity)
            .reduce((a, b) => a + b)
        : 0
    );

    // console.log("Stock Adjust 9");

    const stock = await strapi.controller("api::variant.variant").getStock({
      query: {
        sku: sku,
        location: locationName,
      },
    });
    // console.log("Stock Adjust 10", inventoryQuantity, +stock.length);
    let stockTobeAdjusted;
    if (+inventoryQuantity !== +stock.length) {
      stockTobeAdjusted = {
        sku: sku,
        aseStock: stock.length,
        availableAtShopify: inventoryQuantity,
        inventoryItemId,
      };
      const stockAdjustmentRes = await strapi.entityService.create(
        "api::stock-adjustment.stock-adjustment",
        {
          data: {
            adjustmentStatus: "in-progress",
            name: ctx.query.productName,
            productId: `${ctx.query.product}`,
            publishedAt: new Date(),
            sku: sku,
            variantId: `${ctx.query.variant}`,
            response: JSON.stringify(stockTobeAdjusted),
            source: source,
          },
        }
      );
      try {
        const { data: pushStockRes } = await strapi
          .controller("api::shopify-config.shopify-config")
          .pushStockOverShopify({
            request: {
              body: {
                params: {
                  quantity: +stock.length,
                  inventoryItemId: inventoryItemId,
                  locationId: locationFound,
                },
              },
            },
          });
        // console.log("Stock Adjust 11");
        // await strapi.entityService.create(
        //   "api::stock-adjustment-log.stock-adjustment-log",
        //   {
        //     data: {
        //       variant_id: `${ctx.query.variant}`,
        //       payload: {
        //         quantity: +stock.length,
        //         inventoryItemId: inventoryItemId,
        //         locationId: locationFound,
        //         shopifyStock: inventoryQuantity,
        //       },
        //       response: `${res}`,
        //       product_id: `${ctx.query.product}`,
        //       reason: "Stock Adjusted Over Shopify",
        //       error: null,
        //       happenedAt: new Date(),
        //       publishedAt: new Date(),
        //     },
        //   }
        // );
        await strapi.entityService.update(
          "api::stock-adjustment.stock-adjustment",
          stockAdjustmentRes.id,
          {
            data: {
              adjustmentStatus: "adjusted",
              response: JSON.stringify({
                ...pushStockRes,
                ...stockTobeAdjusted,
              }),
            },
          }
        );
        ctx.body = stockTobeAdjusted;
        // console.log("Stock Adjust 12");
        return stockTobeAdjusted;
      } catch (error) {
        // await strapi.entityService.create(
        //   "api::stock-adjustment-log.stock-adjustment-log",
        //   {
        //     data: {
        //       variant_id: `${ctx.query.variant}`,
        //       payload: {
        //         quantity: +stock.length,
        //         inventoryItemId: inventoryItemId,
        //         locationId: locationFound,
        //         shopifyStock: inventoryQuantity,
        //       },
        //       response: null,
        //       product_id: `${ctx.query.product}`,
        //       reason: "Stock Adjusted Over Shopify",
        //       error: `${error}`,
        //       happenedAt: new Date(),
        //       publishedAt: new Date(),
        //     },
        //   }
        // );
        await strapi.entityService.update(
          "api::stock-adjustment.stock-adjustment",
          stockAdjustmentRes.id,
          {
            data: {
              adjustmentStatus: "error",
              response: JSON.stringify(error),
            },
          }
        );
        ctx.body = error;
        return error;
      }
    }

    return stockTobeAdjusted;
  },

  async adjustStock(ctx) {
    console.log("🔥💸🌏:::::>>>>1 cron job started");
    try {
      const getVariants = async () => {
        try {
          const variants = await strapi.entityService.findMany(
            "api::variant.variant",
            {
              fields: ["sku", "id"],
              filters: {
                purchase_orders_items: {
                  id: {
                    $notNull: true,
                  },
                },
              },
              populate: {
                product: {
                  fields: "*",
                },
              },
            }
          );
          console.log("🔥💸🌏:::::>>>>variant");
          return variants;
        } catch (error) {
          console.log("🔥💸🌏:::::>>>>", error);
        }
      };
      let stockTobeAdjusted = [];
      try {
        const cronLogRes = await strapi.entityService.create(
          "api::cron-job-log.cron-job-log",
          {
            data: {
              variant: null,
              prevStock: "0",
              newStock: "0",
              reason: "Cron Job Started",
              cronJobStart: moment(new Date()).format("DD MMM YYYY [at] HH"),
              publishedAt: new Date(),
            },
          }
        );

        const warehouseLocations = await strapi.entityService.findMany(
          "api::warehouse-destination.warehouse-destination"
        );

        const variants = await getVariants();
        console.log("variants", variants.length);
        if (variants.length === 0) {
          return;
        }
        for (let c1 = 0; c1 < variants.length; c1++) {
          const variant = variants[c1];
          console.log(c1, variant.sku);
          for (let i = 0; i < warehouseLocations.length; i++) {
            const warehouse = warehouseLocations[i];
            if (
              warehouse.name === "Haarlem" ||
              warehouse.name === "Hoofddorp"
            ) {
              if (!warehouse.shopify_warehouse_id) continue;
              console.log(i, warehouse?.name, warehouse.shopify_warehouse_id);
              try {
                const res = await this.adjustStockOverShopify({
                  query: {
                    sku: variant.sku,
                    location: warehouse?.name,
                    variant: variant.id,
                    product: variant.product.id,
                    productName: variant.product.name,
                    source: "Cron Job",
                  },
                });
                stockTobeAdjusted.push(res);
              } catch (error) {
                console.log("1", error);
              }
            }
          }
        }
      } catch (error) {
        console.log("🔥💸🌏:::::>>>>error", error);
      }
    } catch (error) {
      console.error("Error during aggregation:", error);
      ctx.send({ error: error }, 500);
    }
  },

  async createStockLogs(ctx) {
    const { sku } = ctx.query;
    try {
      if (sku !== "Custom Product") {
        const purchaseOrderItems = await strapi
          .controller("api::variant.variant")
          .getStock({
            query: {
              sku,
              status: ["received"],
              isLinkedWithOrderRequired: true,
            },
          });

        const LineItems = await strapi.entityService.findMany(
          "api::line-item.line-item",
          {
            filters: {
              sku: {
                $eq: sku,
              },
              order: {
                createdAtShopify: {
                  $gte: orderCreatedAtShopify,
                },
              },
            },
            populate: {
              order: {
                fields: [
                  "id",
                  "createdAtShopify",
                  "shopify_order_id",
                  "shopify_order_number",
                  "location_name",
                  "createdAtShopifyWithTime",
                  "type",
                ],
              },
              purchase_orders_items: {
                fields: ["id"],
              },
              agreements: {
                fields: ["id", "actionType", "happenedAt"],
              },
            },
          }
        );

        const ordersWithNoLinking = LineItems.filter(
          (el) =>
            el.purchase_orders_items.length === 0 && el.order.type !== "Dumy"
        ).filter((el) =>
          el.agreements.every((agreement) => agreement.actionType === "ORDER")
        );

        const unLinkedLineItems = LineItems.filter(
          (el) => el.purchase_orders_items.length === 0
        );

        const warehouseLocations = await strapi.entityService.findMany(
          "api::warehouse-destination.warehouse-destination"
        );

        const unOrderedProductsPOI = purchaseOrderItems.filter(
          (el) => el.line_item || el.order
        );

        const movedStockPOI = purchaseOrderItems.filter(
          (el) => el.stock_moving_histories.length
        );

        const allMovedPStockPOI = movedStockPOI.flatMap(
          (el) => el.stock_moving_histories
        );

        const allLI = unOrderedProductsPOI.map((el) => ({
          ...(el.line_item
            ? {
                ...el.line_item,
                order: {
                  ...el.line_item.order,
                  location_name: el.warehouse_destination?.name,
                },
              }
            : {
                order: {
                  ...el.order,
                  location_name: el.warehouse_destination?.name,
                },
              }),
          updatedAt:
            el.linkedAt ||
            el.order.createdAtShopifyWithTime ||
            el.order.createdAt,
        }));

        const unLinkedLineItemsOrders = [];
        const unLinkedLineItemsReturns = [];

        for (let i = 0; i < unLinkedLineItems.length; i++) {
          const el = unLinkedLineItems[i];
          const latestReturn = el.agreements
            .filter((action) => action.actionType === "RETURN")
            .map((returnAgreement) => ({
              ...returnAgreement,
              happenedAt: new Date(returnAgreement.happenedAt),
            }))
            .sort((a, b) => b.happenedAt - a.happenedAt);

          if (el.returnedPOI) {
            for (let j = 0; j < el.returnedPOI.length; j++) {
              const returnedPOI = el.returnedPOI[j];
              const purchaseOrderItem = await strapi.entityService.findOne(
                "api::purchase-orders-item.purchase-orders-item",
                returnedPOI.id,
                {
                  populate: {
                    warehouse_destination: {
                      fields: ["name"],
                    },
                    purchase_order: {
                      fields: ["id", "status"],
                    },
                  },
                }
              );
              const order = {
                order:
                  (el?.order?.shopify_order_id ||
                    purchaseOrderItem?.order?.shopify_order_id) &&
                  (el?.order?.shopify_order_number ||
                    purchaseOrderItem?.order?.shopify_order_number)
                    ? {
                        orderId:
                          el?.order?.shopify_order_id ||
                          purchaseOrderItem?.order?.shopify_order_id,
                        orderNumber:
                          el?.order?.shopify_order_number ||
                          purchaseOrderItem?.order?.shopify_order_number,
                        id: el?.order?.id || purchaseOrderItem?.order?.id,
                      }
                    : null,
              };

              // This is the data for the Unlinked Order Case
              const formattedUnLinkedLineItemsOrders = getFormattedData({
                happenedAt: el?.order?.createdAtShopifyWithTime,
                order: order.order,
                reason: `Order-${
                  el?.order?.shopify_order_number.includes("0000") ||
                  purchaseOrderItem?.order?.shopify_order_number.includes(
                    "0000"
                  )
                    ? "#dummy"
                    : el?.order?.shopify_order_number ||
                      purchaseOrderItem?.order?.shopify_order_number
                }`,
                status: "decreased",
                type: "Line Item",
                warehouseDestination:
                  purchaseOrderItem?.warehouse_destination?.name,
              });

              // This is the data for the Return Case
              const formattedUnLinkedLineItemsReturns = getFormattedData({
                happenedAt: latestReturn[0].happenedAt,
                order: order.order,
                status: "increased",
                type: "Return",
                reason: `Order-${el.order.shopify_order_number}#is returned`,
                warehouseDestination:
                  purchaseOrderItem?.warehouse_destination?.name,
              });

              const temp = {
                releasedAt: returnedPOI?.releasedAt,
                ...formattedUnLinkedLineItemsReturns,
              };

              unLinkedLineItemsReturns.push(temp);
              unLinkedLineItemsOrders.push(formattedUnLinkedLineItemsOrders);
            }
          } else if (latestReturn.length > 0) {
            const formattedUnLinkedLineItemsOrders = getFormattedData({
              happenedAt: el?.order?.createdAtShopifyWithTime,
              order: {
                orderId: el?.order?.shopify_order_id,
                orderNumber: el?.order?.shopify_order_number,
                id: el?.order?.id,
              },
              reason: `Order-${
                el?.order?.shopify_order_number.includes("0000")
                  ? "#dummy"
                  : el?.order?.shopify_order_number
              }`,
              status: "decreased",
              type: "Line Item",
              warehouseDestination: el?.order?.location_name,
            });

            const formattedUnLinkedLineItemsReturns = getFormattedData({
              happenedAt: latestReturn[0].happenedAt,
              order: {
                orderId: el?.order?.shopify_order_id,
                orderNumber: el?.order?.shopify_order_number,
                id: el?.order?.id,
              },
              status: "increased",
              type: "Return",
              reason: `Order-${el.order.shopify_order_number}#is returned`,
              warehouseDestination: el?.order?.location_name,
            });

            unLinkedLineItemsReturns.push(formattedUnLinkedLineItemsReturns);
            unLinkedLineItemsOrders.push(formattedUnLinkedLineItemsOrders);
          }
        }

        const mergedLogs = makeStockLogs({
          allLI: allLI,
          allPOI: purchaseOrderItems,
          warehouses: warehouseLocations,
          allMovedPStockPOI: allMovedPStockPOI,
          unLinkedLineItemsOrders: unLinkedLineItemsOrders,
          unLinkedLineItemsReturns: unLinkedLineItemsReturns,
          ordersWithNoLinking: ordersWithNoLinking,
        });

        ctx.body = {
          stockLogs: mergedLogs,
        };
      }
    } catch (error) {
      ctx.send({ error: error }, 500);
    }
  },

  async onHoldStockLogs(ctx) {
    const { sku } = ctx.query;
    try {
      if (sku !== "Custom Product") {
        const purchaseOrderItems = await strapi
          .controller("api::variant.variant")
          .getStock({
            query: {
              sku,
              status: ["created", "draft"],
              isLinkedWithOrderRequired: true,
            },
          });

        const warehouseLocations = await strapi.entityService.findMany(
          "api::warehouse-destination.warehouse-destination"
        );

        const mergedLogs = makeStockLogs({
          allPOI: purchaseOrderItems,
          allLI: [],
          warehouses: warehouseLocations,
          allMovedPStockPOI: [],
          unLinkedLineItemsOrders: [],
          unLinkedLineItemsReturns: [],
          ordersWithNoLinking: [],
        });

        ctx.body = {
          stockLogs: mergedLogs,
        };
      }
    } catch (error) {
      ctx.send({ error: error }, 500);
    }
  },
};
