// @ts-nocheck
"use strict";

const {
  emptyOrderForPOItems,
  emptyLineItemForPOItems,
  dumyImageUrl,
  orderCreatedAtShopify,
} = require("../../../constants");

/**
 * line-item controller
 */

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController(
  "api::line-item.line-item",
  ({ strapi }) => ({
    async deleteAll(ctx) {
      const data = await strapi.entityService.findMany(
        "api::line-item.line-item"
      );
      for (let i = 0; i < data.length; i++) {
        const el = data[i];
        const res = strapi.service("api::line-item.line-item").delete(el.id);
      }
      ctx.body = data;
    },

    async runMigration(ctx) {
      const migrationType = ctx.query.type;
      switch (migrationType) {
        case "REMOVE_IMAGES_FROM_LINE_ITEMS":
          const lineItems = await strapi.entityService.findMany(
            "api::line-item.line-item",
            {
              filters: {
                product_id: {
                  $eq: "null",
                },
              },
            }
          );

          for (let i = 0; i < lineItems.length; i++) {
            const lineItem = lineItems[i];
            const lineItemRes = await strapi.entityService.update(
              "api::line-item.line-item",
              lineItem.id,
              {
                data: {
                  image_url: null,
                  product_id: null,
                },
              }
            );
          }
          break;

        case "UNLINK_RETURNED_LINE_ITEMS_WITH_PURCHASE_ORDERS_ITEMS":
          const orderLineItems = await strapi.entityService.findMany(
            "api::line-item.line-item",
            {
              filters: {
                purchase_orders_items: {
                  id: {
                    $notNull: true,
                  },
                },
              },
              populate: {
                agreements: {
                  fields: ["actionType", "lineType", "quantity"],
                },
                purchase_orders_items: {
                  fields: ["id"],
                },
              },
            }
          );

          let newReturnLineItems = [];
          for (let i = 0; i < orderLineItems.length; i++) {
            const orderLineItem = orderLineItems[i];
            const returnLineItemQuantity = orderLineItem.agreements
              .filter(
                (el) => el.actionType === "RETURN" && el.lineType === "PRODUCT"
              )
              .map((el) => el.quantity)
              .reduce((a, b) => a + b, 0);

            if (returnLineItemQuantity !== 0) {
              for (
                let c1 = 0;
                c1 < orderLineItem.purchase_orders_items.length;
                c1++
              ) {
                const purchaseOrderItemId =
                  orderLineItem.purchase_orders_items[c1].id;
                const purchaseOrderItemRes = await strapi.entityService.update(
                  "api::purchase-orders-item.purchase-orders-item",
                  purchaseOrderItemId,
                  {
                    data: {
                      line_item: null,
                      order: null,
                    },
                  }
                );
                newReturnLineItems.push(purchaseOrderItemRes);
              }
            }
          }
          ctx.body = newReturnLineItems;
          break;

        case "MIGRATION_TO_FIX_ISSUE_WHERE_LINE_ITEM_QUANTITY_IS_LESS_THAN_PURCHASE_ORDERS_ITEMS_LENGTH":
          let movedPoItems = [];
          const strapiLineItems = await strapi.entityService.findMany(
            "api::line-item.line-item",
            {
              filters: {
                purchase_orders_items: {
                  id: {
                    $notNull: true,
                  },
                },
                order: {
                  counting_group: {
                    id: {
                      $null: true,
                    },
                  },
                },
              },
              populate: {
                purchase_orders_items: {
                  fields: ["id", "updatedAt"],
                },
              },
            }
          );
          console.log(strapiLineItems.length);
          const itemsNeedToDelete = [];
          strapiLineItems
            .filter(
              (line_item) =>
                line_item.quantity < line_item.purchase_orders_items.length
            )
            .forEach((line_item) => {
              line_item.purchase_orders_items
                .map((poi) => ({ ...poi, updatedAt: new Date(poi.updatedAt) }))
                .sort((a, b) => a.updatedAt - b.updatedAt)
                .forEach(async (poi, i) => {
                  if (i + 1 > line_item.quantity) {
                    itemsNeedToDelete.push(poi.id);
                  }
                });
            });
          for (const id of itemsNeedToDelete) {
            console.log(id);
            const poItemUpdateRes = await strapi.entityService.update(
              "api::purchase-orders-item.purchase-orders-item",
              id,
              {
                data: {
                  order: emptyOrderForPOItems,
                  line_item: emptyLineItemForPOItems,
                },
              }
            );
            movedPoItems.push(poItemUpdateRes);
          }

          ctx.body = movedPoItems;
          break;

        // case "MIGRATION_TO_FIX_ISSUE_WHERE_LINE_ITEM_SKU_IS_NOT_EQUAL_TO_PURCHASE_ORDER_ITEM_SKU":
        // const LineItems = await strapi.entityService.findMany(
        //   "api::line-item.line-item",
        //   {
        //     filters: {
        //       purchase_orders_items: {
        //         id: {
        //           $notNull: true,
        //         },
        //       },
        //     },
        //     populate: {
        //       purchase_orders_items: {
        //         fields: ["id", "sku", "updatedAt"],
        //       },
        //     },
        //   }
        // );

        // let poItemsMoved = [];
        // for (let i = 0; i < LineItems.length; i++) {
        //   const lineItem = LineItems[i];
        //   for (let c1 = 0; c1 < lineItem.purchase_orders_items.length; c1++) {
        //     const poItem = lineItem.purchase_orders_items[c1];
        //     if (lineItem.sku !== poItem.sku) {
        //       const poItemUpdateRes = await strapi.entityService.update(
        //         "api::purchase-orders-item.purchase-orders-item",
        //         poItem.id,
        //         {
        //           data: {
        //             order: emptyOrderForPOItems,
        //             line_item: emptyLineItemForPOItems,
        //           },
        //         }
        //       );
        //       poItemsMoved.push(poItemUpdateRes);
        //     }
        //   }
        // }

        // ctx.body = poItemsMoved;
        // break;

        case "MIGRATION_TO_FIX_SAME_LINE_ITEMS_CREATED_MULTIPLE_TIMES":
          const duplicateLineItems = await strapi.db.connection
            .select("item_id")
            .count("item_id as count")
            .from("line_items")
            .groupBy("item_id")
            .havingRaw("COUNT(item_id) > 1");
          console.log(duplicateLineItems);
          let releasedStock = [];
          for (let i = 0; i < duplicateLineItems.length; i++) {
            const lineItem = duplicateLineItems[i];
            const strapiLineItem = await strapi.entityService.findMany(
              "api::line-item.line-item",
              {
                filters: {
                  item_id: {
                    $eq: lineItem.item_id,
                  },
                },
                populate: {
                  purchase_orders_items: {
                    fields: ["id"],
                  },
                },
              }
            );

            const sortedLineItems = strapiLineItem.sort(
              (a, b) =>
                b.purchase_orders_items.length - a.purchase_orders_items.length
            );
            console.log(sortedLineItems);

            const lineItemDeleteRes = await strapi.entityService.delete(
              "api::line-item.line-item",
              sortedLineItems[sortedLineItems.length - 1].id
            );
            console.log(lineItemDeleteRes);

            for (
              let b1 = 0;
              b1 <
              sortedLineItems[sortedLineItems.length - 1].purchase_orders_items
                .length;
              b1++
            ) {
              const poItem =
                sortedLineItems[sortedLineItems.length - 1]
                  .purchase_orders_items[b1];
              const poItemUpdateRes = await strapi.entityService.update(
                "api::purchase-orders-item.purchase-orders-item",
                poItem.id,
                {
                  data: {
                    order: null,
                    line_item: null,
                  },
                }
              );
              releasedStock.push(poItemUpdateRes);
            }
          }

          ctx.body = releasedStock;
          break;

        case "MIGRATION_TO_RELEASE_STOCK_FOR_ORDERS_WHERE_CREATEDATSHOPIFY_IS_LESS_THAN_23RD_JUNE_2024":
          const lineitems = await strapi.entityService.findMany(
            "api::line-item.line-item",
            {
              filters: {
                order: { createdAtShopify: { $lt: orderCreatedAtShopify } },
                purchase_orders_items: { id: { $notNull: true } },
              },
              fields: ["id", "sku", "quantity", "variant_id"],
              populate: {
                order: {
                  fields: ["id", "location_name", "createdAtShopify"],
                },
                purchase_orders_items: {
                  fields: ["id"],
                },
              },
              sort: ["createdAt:asc"],
            }
          );

          let updatedEntries = [];
          for (let i = 0; i < lineitems.length; i++) {
            const lineItem = lineitems[i];
            for (let c1 = 0; c1 < lineItem.purchase_orders_items.length; c1++) {
              const poItem = lineItem.purchase_orders_items[c1];
              const poItemRes = await strapi.entityService.update(
                "api::purchase-orders-item.purchase-orders-item",
                poItem.id,
                {
                  data: {
                    order: emptyOrderForPOItems,
                    line_item: emptyLineItemForPOItems,
                  },
                }
              );
              updatedEntries.push({
                order: lineItem.order.id,
                lineItem: lineItem.id,
                poItem: poItem.id,
              });
            }
          }

          ctx.body = updatedEntries;
          break;

        case "MIGRATION_TO_FIX_WRONG_LINKING_OF_STOCK":
          const linkedLineItems = await strapi.entityService.findMany(
            "api::line-item.line-item",
            {
              filters: {
                purchase_orders_items: {
                  id: {
                    $notNull: true,
                  },
                },
              },
              fields: ["id", "variant_id", "sku"],
              populate: {
                purchase_orders_items: {
                  fields: [
                    "id",
                    "sku",
                    "purchasePrice",
                    "payment_type",
                    "shipping_cost",
                  ],
                  populate: {
                    variant: {
                      fields: ["sku", "shopify_variant_id", "sku"],
                      populate: {
                        product: {
                          fields: ["name"],
                        },
                      },
                    },
                    purchase_order: {
                      fields: ["id"],
                    },
                  },
                },
                order: {
                  fields: ["id"],
                },
              },
            }
          );

          const handleDeleteandCreateNewPOItems = async (poItem, lineItem) => {
            const poItemData = await strapi
              .controller("api::variant.variant")
              .checkVariantsForOWPO({
                request: {
                  body: {
                    data: {
                      lineItemIds: [lineItem.id],
                    },
                  },
                },
              });
            const poItemRes = await strapi.entityService.delete(
              "api::purchase-orders-item.purchase-orders-item",
              poItem.id
            );
            const poItemCreateRes = await strapi.entityService.create(
              "api::purchase-orders-item.purchase-orders-item",
              {
                data: {
                  sku: poItemData[0].sku,
                  name: poItemData[0].title,
                  purchasePrice: poItem.purchasePrice,
                  payment_type: poItem.payment_type,
                  purchase_order: poItem.purchase_order.id,
                  order: poItemData[0].order_id
                    ? String(poItemData[0].order_id)
                    : null,
                  variant: poItemData[0].variant_id,
                  warehouse_destination: poItemData[0].destination,
                  line_item: poItemData[0]?.lineItemId,
                  publishedAt: new Date(),
                  shipping_cost: poItem.shipping_cost,
                  linkedAt: String(new Date()),
                  source: "Migration to fix wrong stock linking",
                },
              }
            );
            wrongLinkedStock.push({
              new: {
                sku: poItemData[0].sku,
                name: poItemData[0].title,
                purchasePrice: poItem.purchasePrice,
                payment_type: poItem.payment_type,
                purchase_order: poItem.purchase_order.id,
                order: poItemData[0].order_id
                  ? String(poItemData[0].order_id)
                  : null,
                variant: poItemData[0].variant_id,
                warehouse_destination: poItemData[0].destination,
                line_item: poItemData[0]?.lineItemId,
                publishedAt: new Date(),
                shipping_cost: poItem.shipping_cost,
                linkedAt: String(new Date()),
                source: "Migration to fix wrong stock linking",
              },
              prev: lineItem,
            });
          };

          let wrongLinkedStock = [];
          console.log(linkedLineItems.length);
          for (let i = 0; i < linkedLineItems.length; i++) {
            const lineItem = linkedLineItems[i];
            console.log(i);
            for (let c1 = 0; c1 < lineItem.purchase_orders_items.length; c1++) {
              const poItem = lineItem.purchase_orders_items[c1];
              if (lineItem.variant_id) {
                console.log("lineItem.variant_id");
                if (poItem?.variant?.shopify_variant_id) {
                  console.log("poItem?.variant?.shopify_variant_id");
                  if (
                    lineItem.variant_id !==
                      poItem?.variant?.shopify_variant_id &&
                    !lineItem.sku
                  ) {
                    // await handleDeleteandCreateNewPOItems(poItem, lineItem);
                  }
                } else if (lineItem.sku && lineItem.sku !== poItem.sku) {
                  console.log("lineItem.sku && lineItem.sku !== poItem.sku");
                  // await handleDeleteandCreateNewPOItems(poItem, lineItem);
                }
              } else if (lineItem.sku) {
                if (lineItem.sku !== poItem.sku) {
                  console.log("lineItem.sku !== poItem.sku");
                  //await handleDeleteandCreateNewPOItems(poItem, lineItem)
                }
              }
            }
          }

          ctx.body = wrongLinkedStock;

          break;

        case "MIGRATION_TO_FIX_WRONG_LINKING_OF_STOCK_ON_THE_BASE_OF_LOCATION":
          const poItemsLinked = await strapi.entityService.findMany(
            "api::purchase-orders-item.purchase-orders-item",
            {
              filters: {
                line_item: {
                  id: {
                    $notNull: true,
                  },
                },
                order: {
                  id: {
                    $notNull: true,
                  },
                },
              },
              populate: {
                order: {
                  fields: ["id", "location_name"],
                },
                warehouse_destination: {
                  fields: ["id", "name"],
                },
              },
            }
          );

          let wrongLinked = [];

          for (let i = 0; i < poItemsLinked.length; i++) {
            const poItem = poItemsLinked[i];
            if (
              poItem.order.location_name !== poItem.warehouse_destination.name
            ) {
              wrongLinked.push(poItem);
            }
          }
          ctx.body = wrongLinked;
          break;

        case "MIGRATION_TO_FIX_LINE_ITEM_WITH_WRONG_PRODUCT_ID_SYNTAX":
          const lineItemswithWrongSyntax = await strapi.entityService.findMany(
            "api::line-item.line-item",
            {
              filters: {
                product_id: {
                  $notContainsi: "gid://shopify/Product/",
                },
              },
            }
          );
          console.log(lineItemswithWrongSyntax.length);
          for (let i = 0; i < lineItemswithWrongSyntax.length; i++) {
            const lineItem = lineItemswithWrongSyntax[i];
            console.log(i);
            if (lineItem.product_id !== "null") {
              console.log("lineItem.product_id !== null", lineItem.product_id);
              const lineItemUpdateRes = await strapi.entityService.update(
                "api::line-item.line-item",
                lineItem.id,
                {
                  data: {
                    product_id: `gid://shopify/Product/${lineItem.product_id}`,
                  },
                }
              );
            } else if (lineItem.product_id === "null") {
              console.log("lineItem.product_id === null", lineItem.product_id);
              const lineItemUpdateRes = await strapi.entityService.update(
                "api::line-item.line-item",
                lineItem.id,
                {
                  data: {
                    product_id: null,
                  },
                }
              );
            }
          }

          ctx.body = lineItemswithWrongSyntax;
          break;

        // case "GET_LINE_ITEM_WITH_NO_FULFILLMENT_LOCATION":
        //   // Can not run directly need to comment few code in order webhook and then run it
        //   const items = await strapi.entityService.findMany(
        //     "api::line-item.line-item",
        //     {
        //       filters: {
        //         fulfillmentLocation: {
        //           $null: true,
        //         },
        //       },
        //       populate: {
        //         order: {
        //           fields: "*",
        //         },
        //       },
        //       sort: "createdAt:desc",
        //     }
        //   );

        //   const fulfillmentLineItems = items.filter(
        //     (item) =>
        //       item.order.fulfilment_status === "FULFILLED" &&
        //       item.order.createdAtShopify > orderCreatedAtShopify
        //   );

        //   for (let i = 0; i < fulfillmentLineItems.length; i++) {
        //     const lineItem = fulfillmentLineItems[i];
        //     console.log(i);
        //     const orderWebhookRes = await strapi
        //       .controller("api::order.order")
        //       .orderWebhook({
        //         query: {
        //           shop: 11,
        //         },
        //         request: {
        //           body: {
        //             id: lineItem.order.shopify_order_id.split("/")[4],
        //           },
        //         },
        //       });
        //   }

        //   ctx.body = fulfillmentLineItems;
        //   break;

        case "MIGRATION_TO_FIX_WHERE_STOCK_LOCATION_IS_NOT_EQUAL_TO_ORDER_FULFILLMENT_LOCATION":
          const wrongLinkedLineItems = await strapi.entityService.findMany(
            "api::line-item.line-item",
            {
              filters: {
                purchase_orders_items: {
                  id: {
                    $notNull: true,
                  },
                },
                order: {
                  counting_group: {
                    id: {
                      $null: true,
                    },
                  },
                },
              },
              populate: {
                order: {
                  fields: ["id", "createdAtShopify", "fulfilment_status"],
                },
                purchase_orders_items: {
                  fields: ["id"],
                  populate: {
                    warehouse_destination: {
                      fields: ["name"],
                    },
                  },
                },
              },
            }
          );

          let lineItemsData = [];
          for (let i = 0; i < wrongLinkedLineItems.length; i++) {
            const lineItem = wrongLinkedLineItems[i];
            for (let c1 = 0; c1 < lineItem.purchase_orders_items.length; c1++) {
              const poItem = lineItem.purchase_orders_items[c1];
              if (
                poItem.warehouse_destination.name !==
                  lineItem.fulfillmentLocation &&
                lineItem.order.fulfilment_status === "FULFILLED" &&
                lineItem.fulfillmentLocation
              ) {
                console.log(
                  poItem.warehouse_destination.name,
                  lineItem.fulfillmentLocation,
                  lineItem.sku
                );

                const strapiPoItem = await strapi
                  .controller("api::variant.variant")
                  .getStock({
                    query: {
                      sku: lineItem.sku,
                      location: lineItem.fulfillmentLocation,
                    },
                  });
                console.log(strapiPoItem);
                lineItemsData.push(lineItem);
                // const poItemReleaseRes = await strapi.entityService.update(
                //   "api::purchase-orders-item.purchase-orders-item",
                //   lineItem.purchase_orders_items[0].id,
                //   {
                //     data: {
                //       line_item: null,
                //       order: null,
                //     },
                //   }
                // );
                // if (strapiPoItem.length > 0) {
                //   const poItemLinkRes = await strapi.entityService.update(
                //     "api::purchase-orders-item.purchase-orders-item",
                //     strapiPoItem[0].id,
                //     {
                //       data: {
                //         line_item: lineItem.id,
                //         order: lineItem.order.id,
                //       },
                //     }
                //   );

                //   console.log(poItemLinkRes);
                // }
              }
            }
          }

          ctx.body = lineItemsData;
          break;

        case "RELEASE_STOCK_WHERE_ORDER_IS_RETURNED":
          const returnedLineItems = await strapi.entityService.findMany(
            "api::line-item.line-item",
            {
              filters: {
                agreements: {
                  actionType: {
                    $eq: "RETURN",
                  },
                },
                purchase_orders_items: {
                  id: {
                    $notNull: true,
                  },
                },
              },
              populate: {
                order: {
                  fields: ["id"],
                },
              },
            }
          );

          for (let i = 0; i < returnedLineItems.length; i++) {
            const returnedLineItem = returnedLineItems[i];
            console.log(i);
            await strapi.controller("api::order.order").releaseReturnedStock({
              query: {
                orderId: returnedLineItem.order.id,
              },
            });
          }

          ctx.body = returnedLineItems;
          break;

        case "MIGRATION_TO_DEDUCT_ORDERS_FROM_COUNTING_GROUP":
          const countingGroupId = ctx.query.id;
          const countingGroup = await strapi.entityService.findOne(
            "api::counting-group.counting-group",
            countingGroupId,
            {
              populate: {
                warehouse_destination: {
                  fields: "*",
                },
              },
            }
          );

          const orders = await strapi.entityService.findMany(
            "api::order.order",
            {
              filters: {
                createdAtShopifyWithTime: {
                  $gte: countingGroup.createdAt,
                },
              },
              populate: {
                line_items: {
                  fields: "*",
                },
              },
            }
          );

          const lineItemsWithLocation = orders
            .flatMap((el) => el.line_items)
            .filter(
              (el) =>
                el.fulfillmentLocation ===
                countingGroup.warehouse_destination.name
            );

          for (let i = 0; i < lineItemsWithLocation.length; i++) {
            const lineItem = lineItemsWithLocation[i];
            const counting = await strapi.entityService.findMany(
              "api::counting.counting",
              {
                filters: {
                  variant: {
                    sku: {
                      $eq: lineItem.sku,
                    },
                  },
                  counting_group: {
                    id: {
                      $eq: countingGroupId,
                    },
                  },
                },
              }
            );

            if (counting.length > 0) {
              console.log(+counting[0].scannedProducts, lineItem.quantity, {
                data: {
                  scannedProducts:
                    +counting[0].scannedProducts - lineItem.quantity,
                },
              });
              const countingUpdateRes = await strapi.entityService.update(
                "api::counting.counting",
                counting[0].id,
                {
                  data: {
                    scannedProducts:
                      +counting[0].scannedProducts - lineItem.quantity,
                  },
                }
              );
            }
          }

          ctx.body = lineItemsWithLocation;
          break;
      }
    },

    async ordersWithoutPurchaseOrder(ctx) {
      const lineItems = await strapi.entityService.findMany(
        "api::line-item.line-item",
        {
          ...ctx.query,
          populate: {
            purchase_orders_items: {
              fields: ["id"],
            },
            agreements: {
              fields: ["actionType", "lineType", "quantity"],
            },
            order: {
              fields: ["id", "shopify_order_number", "location_name"],
            },
            variant: {
              fields: ["id"],
            },
          },
        }
      );

      let newLineItems = [];
      for (let i = 0; i < lineItems.length; i++) {
        const lineItem = lineItems[i];
        // Commenting it out because when user will select from checkboxes it will get take care.

        // if (!lineItem.product_id && !lineItem.variant_id && !lineItem.variant) {
        //   const productFoundRes = await strapi.entityService.findMany(
        //     "api::variant.variant",
        //     {
        //       filters: {
        //         product: {
        //           name: {
        //             $eq: lineItem.name,
        //           },
        //         },
        //       },
        //     }
        //   );
        //   if (!productFoundRes) {
        //     const productRes = await strapi.entityService.create(
        //       "api::product.product",
        //       {
        //         data: {
        //           name: lineItem.name,
        //           image_url: dumyImageUrl,
        //           type: "Custom Product",
        //           publishedAt: new Date(),
        //         },
        //       }
        //     );

        //     const variantRes = await strapi.entityService.create(
        //       "api::variant.variant",
        //       {
        //         data: {
        //           type: "Custom Product",
        //           product: productRes.id,
        //           sku: "Custom Product",
        //           publishedAt: new Date(),
        //         },
        //       }
        //     );

        //     if (variantRes) {
        //       const strapiLineItemRes = await strapi.entityService.update(
        //         "api::line-item.line-item",
        //         lineItem.id,
        //         {
        //           data: {
        //             variant: variantRes.id,
        //           },
        //           populate: {
        //             purchase_orders_items: {
        //               fields: ["id"],
        //             },
        //             agreements: {
        //               fields: ["actionType", "lineType", "quantity"],
        //             },
        //             order: {
        //               fields: ["id", "shopify_order_number"],
        //             },
        //             variant: {
        //               fields: ["id"],
        //             },
        //           },
        //         }
        //       );

        //       const returnFound = strapiLineItemRes.agreements
        //         .filter(
        //           (el) =>
        //             el.actionType === "RETURN" && el.lineType === "PRODUCT"
        //         )
        //         .map((el) => el.quantity)
        //         .reduce((a, b) => a + b, 0);
        //       if (strapiLineItemRes.quantity !== Math.abs(returnFound)) {
        //         newLineItems.push({
        //           ...strapiLineItemRes,
        //           quantity: strapiLineItemRes.quantity - Math.abs(returnFound),
        //           disableLineItem: false,
        //         });
        //       }
        //     }
        //   } else {
        //     const strapiLineItemRes = await strapi.entityService.update(
        //       "api::line-item.line-item",
        //       lineItem.id,
        //       {
        //         data: {
        //           variant: productFoundRes.id,
        //         },
        //         populate: {
        //           purchase_orders_items: {
        //             fields: ["id"],
        //           },
        //           agreements: {
        //             fields: ["actionType", "lineType", "quantity"],
        //           },
        //           order: {
        //             fields: ["id", "shopify_order_number"],
        //           },
        //           variant: {
        //             fields: ["id"],
        //           },
        //         },
        //       }
        //     );

        //     const returnFound = strapiLineItemRes.agreements
        //       .filter(
        //         (el) => el.actionType === "RETURN" && el.lineType === "PRODUCT"
        //       )
        //       .map((el) => el.quantity)
        //       .reduce((a, b) => a + b, 0);
        //     if (strapiLineItemRes.quantity !== Math.abs(returnFound)) {
        //       newLineItems.push({
        //         ...strapiLineItemRes,
        //         quantity: strapiLineItemRes.quantity - Math.abs(returnFound),
        //         disableLineItem: false,
        //       });
        //     }
        //   }
        // } else if (
        //   lineItem.quantity !== lineItem.purchase_orders_items.length
        // ) {
        if (lineItem.quantity > lineItem.purchase_orders_items.length) {
          const returnFound = lineItem.agreements
            .filter(
              (el) => el.actionType === "RETURN" && el.lineType === "PRODUCT"
            )
            .map((el) => el.quantity)
            .reduce((a, b) => a + b, 0);
          if (lineItem.quantity !== Math.abs(returnFound)) {
            newLineItems.push({
              ...lineItem,
              quantity: lineItem.quantity - Math.abs(returnFound),
            });
            // }
          }
        }
      }

      ctx.body = newLineItems;
    },

    async getWrongLinkedLineItems(ctx) {
      const wrongLinkedLineItems = await strapi.entityService.findMany(
        "api::line-item.line-item",
        {
          filters: {
            purchase_orders_items: {
              id: {
                $notNull: true,
              },
            },
            order: {
              counting_group: {
                id: {
                  $null: true,
                },
              },
            },
          },
          populate: {
            order: {
              fields: ["*"],
            },
            purchase_orders_items: {
              fields: ["id"],
              populate: {
                warehouse_destination: {
                  fields: ["name"],
                },
              },
            },
          },
        }
      );

      let lineItemsData = [];
      for (let i = 0; i < wrongLinkedLineItems.length; i++) {
        const lineItem = wrongLinkedLineItems[i];
        for (let c1 = 0; c1 < lineItem.purchase_orders_items.length; c1++) {
          const poItem = lineItem.purchase_orders_items[c1];
          if (
            poItem.warehouse_destination.name !== lineItem.fulfillmentLocation
          ) {
            lineItemsData.push(lineItem);
          }
        }
      }

      ctx.body = lineItemsData;
    },
  })
);
