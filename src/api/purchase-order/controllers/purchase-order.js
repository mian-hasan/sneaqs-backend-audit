// @ts-nocheck
"use strict";

/**
 * purchase-order controller
 */

const { createCoreController } = require("@strapi/strapi").factories;

const moment = require("moment");
const { orderCreatedAtShopify } = require("../../../constants");

const { Mutex } = require("async-mutex");
const { getPaginatedData } = require("../../product/services/custom-product");

const mutex = new Mutex();

module.exports = createCoreController(
  "api::purchase-order.purchase-order",
  ({ strapi }) => ({
    async deleteAll(ctx) {
      const data = await strapi.entityService.findMany(
        "api::purchase-order.purchase-order"
      );
      for (let i = 0; i < data.length; i++) {
        const el = data[i];
        const res = strapi
          .service("api::purchase-order.purchase-order")
          .delete(el.id);
      }
      ctx.body = data;
    },

    async getStockForOnlineOrders(ctx) {
      const poItems = ctx.request.body;
      const groupedByWarehouse = poItems.reduce((acc, item) => {
        const warehouseName = item.warehouse_destination.name;
        if (!acc[warehouseName]) {
          acc[warehouseName] = { count: 0, items: [] };
        }
        acc[warehouseName].count += 1;
        acc[warehouseName].items.push(item);
        return acc;
      }, {});

      const sortedWarehouses = Object.entries(groupedByWarehouse).sort(
        (a, b) => b[1].count - a[1].count
      );

      let maxWarehouse = sortedWarehouses[0];
      if (
        sortedWarehouses.length > 1 &&
        sortedWarehouses[0][1].count === sortedWarehouses[1][1].count
      ) {
        const warehousesWithSameStockQuantity = [
          sortedWarehouses[0],
          sortedWarehouses[1],
        ];

        const haarlemWarehouse = warehousesWithSameStockQuantity.find(
          ([name]) => name === "Haarlem"
        );
        if (haarlemWarehouse) {
          maxWarehouse = haarlemWarehouse;
        }
      }

      const warehouseStock = { name: maxWarehouse?.[0], ...maxWarehouse?.[1] };

      return warehouseStock.items || [];
    },

    async getStockForPhysicalOrders(ctx) {
      const availableStock = ctx.request.body.stock;
      const onHoldStock = ctx.request.body.onHoldStock;
      const location = ctx.query.location;

      const stockWithFulfillmentLocation = availableStock.filter(
        (el) => el.warehouse_destination.name === location
      );

      const onHoldStockFound = onHoldStock.filter(
        (el) => el.warehouse_destination.name === location
      );

      let stock = [];
      if (stockWithFulfillmentLocation.length > 0) {
        stock = stockWithFulfillmentLocation;
      } else if (onHoldStockFound.length > 0) {
        stock = [];
      } else {
        stock = [];
      }

      return stock;
    },

    async getReturnedQuantity(ctx) {
      const agreements = ctx.request.body.agreements;
      const lineItemQuantity = ctx.request.body.lineItemQuantity;

      const agreementQuantity = agreements
        .filter((el) => el.actionType === "RETURN" && el.lineType === "PRODUCT")
        .map((el) => el.quantity)
        .reduce((a, b) => a + b, 0);

      const lineItemsQuantityForLinking =
        lineItemQuantity - Math.abs(agreementQuantity);

      return lineItemsQuantityForLinking;
    },

    async backOrderLinking(ctx) {
      const orderId = ctx.request.body.data.orderId;
      if (!orderId) return;
      console.log("1");
      let poids = [];
      console.log("2");
      if (ctx.request.body.data.ids.length > 0) {
        poids = ctx.request.body.data.ids;
      } else {
        const po = await strapi.entityService.findMany(
          "api::purchase-order.purchase-order",
          {
            filters: {
              status: "received",
            },
          }
        );

        poids = po.map((el) => el.id);
      }
      const lineItems = await strapi.entityService.findMany(
        "api::line-item.line-item",
        {
          filters: {
            order: {
              id: {
                $eq: orderId,
              },
            },
            purchase_orders_items: { id: { $null: true } },
          },
          fields: [
            "id",
            "sku",
            "quantity",
            "variant_id",
            "fulfillmentLocation",
          ],
          populate: {
            order: {
              fields: [
                "id",
                "location_name",
                "createdAtShopify",
                "fulfilment_status",
                "pos_location",
                "sourceName",
                "shopify_order_number",
              ],
            },
            agreements: {
              fields: ["actionType", "lineType", "quantity", "totalPrice"],
            },
          },
          sort: ["createdAt:asc"],
        }
      );
      console.log("4", lineItems.length);
      if (lineItems) {
        console.log("5");
        for (let i = lineItems.length - 1; i >= 0; i--) {
          console.log("6");
          const lineItem = lineItems[i];

          const lineItemsQuantityForLinking = await this.getReturnedQuantity({
            request: {
              body: {
                agreements: lineItem.agreements,
                lineItemQuantity: lineItem.quantity,
              },
            },
          });

          if (lineItemsQuantityForLinking <= 0) continue;

          console.log("7");
          let stock = [];
          stock = await strapi.controller("api::variant.variant").getStock({
            query: {
              sku: lineItem.sku,
            },
          });

          const onHoldStock = await strapi
            .controller("api::variant.variant")
            .getStock({
              query: {
                sku: lineItem.sku,
                status: ["draft", "created"],
              },
            });

          let poItems = [];
          if (lineItem.order.sourceName === "web") {
            poItems = await this.getStockForOnlineOrders({
              request: {
                body: stock,
              },
            });
          } else {
            poItems = await this.getStockForPhysicalOrders({
              request: {
                body: {
                  stock: stock,
                  onHoldStock: onHoldStock,
                },
              },
              query: {
                location: lineItem.fulfillmentLocation,
              },
            });
          }

          if (poItems?.length > 0 && lineItem.order.fulfilment_status !== "UNFULFILLED") {
            for (let c1 = 0; c1 < lineItemsQuantityForLinking; c1++) {
              const poItem = poItems[c1];
              console.log("11");
              if (!poItem) continue;
              const poItemUpdateRes = await strapi.entityService.update(
                "api::purchase-orders-item.purchase-orders-item",
                poItem.id,
                {
                  data: {
                    order: lineItem.order.id,
                    line_item: lineItem.id,
                    linkedAt: String(new Date()),
                    source: ctx.query.source,
                    stockWhileLinking: stock,
                  },
                }
              );
            }
          } else if (lineItem.order.fulfilment_status === "UNFULFILLED") {
            const notificationRes = await strapi
              .controller("api::notification.notification")
              .createOrderNotifications({
                request: {
                  body: {
                    data: {
                      id: lineItem.order.shopify_order_number.split("-")[0],
                      reason: `Order ${
                        lineItem.order.shopify_order_number.split("-")[0]
                      } Ready To be Fulfilled`,
                      type: "Order",
                      location: lineItem.order.location_name,
                    },
                  },
                },
              });
          }
        }
      }
      ctx.body = lineItems;
    },

    async findingItems(ctx) {
      const warehouses = await strapi.entityService.findMany(
        "api::warehouse-destination.warehouse-destination"
      );

      for (let a1 = 0; a1 < warehouses.length; a1++) {
        const warehouse = warehouses[a1];
        const realPoItems = await strapi.entityService.findMany(
          "api::purchase-orders-item.purchase-orders-item",
          {
            filters: {
              $and: [
                {
                  order: {
                    id: {
                      $notNull: true,
                    },
                  },
                },
                {
                  order: {
                    shopify_order_id: {
                      $containsi: "00000-",
                    },
                  },
                },
                {
                  purchase_order: {
                    counting_group: {
                      id: {
                        $null: true,
                      },
                    },
                  },
                },
                {
                  warehouse_destination: {
                    id: {
                      $eq: warehouse.id,
                    },
                  },
                },
              ],
            },
            populate: {
              order: {
                fields: ["id", "shopify_order_id"],
              },
            },
          }
        );
        console.log("🔥💸🌏:::::>>>>", realPoItems.length);
        const dummyPoItems = await strapi.entityService.findMany(
          "api::purchase-orders-item.purchase-orders-item",
          {
            filters: {
              $or: [
                {
                  order: {
                    shopify_order_id: {
                      $notContainsi: "00000-",
                    },
                  },
                },
                {
                  order: {
                    id: {
                      $null: true,
                    },
                  },
                },
              ],
              warehouse_destination: {
                id: {
                  $eq: warehouse.id,
                },
              },
              purchase_order: {
                counting_group: {
                  id: {
                    $notNull: true,
                  },
                },
              },
            },
            populate: {
              order: {
                fields: ["id", "shopify_order_id"],
              },
            },
          }
        );

        console.log("🔥💸🌏:::::>>>>", dummyPoItems.length);
        const getPoItemsData = (items) => {
          const poItems = Object.values(
            items.reduce((acc, item) => {
              const { sku, id, order } = item;

              if (!acc[sku]) {
                acc[sku] = {
                  poItemsIds: [],
                  sku: sku,
                  quantity: 0,
                  orderDetails: [],
                };
              }

              acc[sku].poItemsIds.push(id);
              acc[sku].quantity += 1;
              acc[sku].orderDetails.push(order);

              return acc;
            }, {})
          );
          return poItems;
        };

        const dummyPoItemsWithOrder = dummyPoItems.filter(
          (el) => el.order !== null
        );

        const dummyPoItemsWithOutOrder = dummyPoItems.filter(
          (el) => el.order === null
        );

        const newRealPoItems = getPoItemsData(realPoItems);
        const newDummyPoItems = getPoItemsData(
          dummyPoItemsWithOrder.concat(dummyPoItemsWithOutOrder)
        );

        for (let i = 0; i < newRealPoItems.length; i++) {
          const item = newRealPoItems[i];
          const itemFound = newDummyPoItems.find((el) => el.sku === item.sku);
          for (let c1 = 0; c1 < item.quantity; c1++) {
            if (itemFound) {
              console.log("🔥💸🌏:::::>>>>", itemFound);
              const realPoItemId = item.poItemsIds[c1];
              const dummyPoItemId = itemFound.poItemsIds[c1];
              const realPoItemOrder = item.orderDetails[c1];
              const dummyPoItemOrder = itemFound.orderDetails[c1];
              if (dummyPoItemOrder && dummyPoItemId) {
                console.log(
                  "🔥💸🌏:::::>>>>",
                  realPoItemId,
                  dummyPoItemOrder.id,
                  dummyPoItemId,
                  realPoItemOrder.id
                );
                const realPoItemRes = await strapi.entityService.update(
                  "api::purchase-orders-item.purchase-orders-item",
                  realPoItemId,
                  {
                    data: {
                      order: dummyPoItemOrder.id,
                    },
                  }
                );
                const dummyPoItemRes = await strapi.entityService.update(
                  "api::purchase-orders-item.purchase-orders-item",
                  dummyPoItemId,
                  {
                    data: {
                      order: realPoItemOrder.id,
                    },
                  }
                );
              } else if (dummyPoItemId) {
                console.log(
                  "🔥💸🌏:::::>>>>",
                  realPoItemId,
                  dummyPoItemId,
                  realPoItemOrder.id
                );
                const realPoItemRes = await strapi.entityService.update(
                  "api::purchase-orders-item.purchase-orders-item",
                  realPoItemId,
                  {
                    data: {
                      order: null,
                    },
                  }
                );
                const dummyPoItemRes = await strapi.entityService.update(
                  "api::purchase-orders-item.purchase-orders-item",
                  dummyPoItemId,
                  {
                    data: {
                      order: realPoItemOrder.id,
                    },
                  }
                );
              } else {
                const realPoItemRes = await strapi.entityService.update(
                  "api::purchase-orders-item.purchase-orders-item",
                  realPoItemId,
                  {
                    data: {
                      order: null,
                    },
                  }
                );
              }
            } else {
              const poItemId = item.poItemsIds[c1];
              console.log("🔥💸🌏:::::>>>>", poItemId);
              const poItemRes = await strapi.entityService.update(
                "api::purchase-orders-item.purchase-orders-item",
                poItemId,
                {
                  data: {
                    order: null,
                  },
                }
              );
            }
          }
        }
      }
      return warehouses;
    },

    async clonePurchaseOrder(ctx) {
      const purchaseOrder = await strapi.entityService.findOne(
        "api::purchase-order.purchase-order",
        // @ts-ignore
        ctx.query.poId,
        {
          populate: {
            supplier: {
              fields: ["id"],
            },
            warehouse_destination: {
              fields: ["id"],
            },
            purchase_orders_items: {
              fields: [
                "id",
                "name",
                "payment_type",
                "purchasePrice",
                "sku",
                "shipping_cost",
              ],
              populate: {
                variant: {
                  fields: ["id"],
                },
                warehouse_destination: {
                  fields: ["id"],
                },
              },
            },
            users_permissions_user: {
              fields: ["id"],
            },
          },
        }
      );

      const poRes = await strapi.entityService.create(
        "api::purchase-order.purchase-order",
        {
          data: {
            currency: purchaseOrder?.currency,
            note: purchaseOrder?.note,
            reference: purchaseOrder?.reference,
            shipment_date: purchaseOrder?.shipment_date,
            shipping_carrier: purchaseOrder?.shipping_carrier,
            tracking_number: purchaseOrder?.tracking_number,
            status: "created",
            supplier: purchaseOrder?.supplier?.id,
            warehouse_destination: purchaseOrder?.warehouse_destination?.id,
            isEditing: false,
            publishedAt: new Date(),
            users_permissions_user: purchaseOrder?.users_permissions_user?.id,
            shipping_cost: purchaseOrder?.shipping_cost,
          },
        }
      );

      for (let i = 0; i < purchaseOrder.purchase_orders_items.length; i++) {
        const poItem = purchaseOrder.purchase_orders_items[i];

        const poItemRes = await strapi.entityService.create(
          "api::purchase-orders-item.purchase-orders-item",
          {
            data: {
              name: poItem.name,
              purchasePrice: poItem.purchasePrice,
              payment_type: poItem.payment_type,
              sku: poItem.sku,
              variant: poItem.variant.id,
              purchase_order: poRes.id,
              warehouse_destination: poItem.warehouse_destination.id,
              publishedAt: new Date(),
              shipping_cost: poItem.shipping_cost,
            },
          }
        );
      }
      ctx.body = purchaseOrder;
    },

    async linkPurchaseOrderWithUser(ctx) {
      const purchaseOrders = await strapi.entityService.findMany(
        "api::purchase-order.purchase-order"
      );

      for (let i = 0; i < purchaseOrders.length; i++) {
        const purchaseOrder = purchaseOrders[i];
        try {
          const res = await strapi.entityService.update(
            "api::purchase-order.purchase-order",
            purchaseOrder.id,
            {
              data: {
                users_permissions_user: 2,
              },
            }
          );
        } catch (error) {
          console.log("🔥💸🌏:::::>>>>", error);
        }
        continue;
      }
      ctx.body = purchaseOrders;
    },
    async getPaginatedPurchaseOrders(ctx) {
      const {
        page,
        pageSize,
        isChecked,
        priceNeeded,
        status,
        warehouse,
        supplier,
      } = ctx.query;

      const po = await strapi.db.connection
        .select("po.id as purchase_order_id")
        .from("purchase_orders as po")
        .join(
          "purchase_orders_items_purchase_order_links as poipl",
          "po.id",
          "poipl.purchase_order_id"
        )
        .join(
          "purchase_orders_items as poi",
          "poipl.purchase_orders_item_id",
          "poi.id"
        )
        .leftJoin(
          "purchase_orders_items_order_links as poil",
          "poi.id",
          "poil.purchase_orders_item_id"
        )
        .leftJoin("orders as o", "poil.order_id", "o.id")
        .groupBy("po.id")
        .havingRaw(
          "COUNT(DISTINCT CASE WHEN o.type != 'Dumy' OR o.id IS NULL THEN po.id END) > 0"
        );

      const purchaseOrderIds = po.map((el) => el.purchase_order_id);

      const purchaseOrders = await strapi.entityService.findMany(
        "api::purchase-order.purchase-order",
        {
          sort: ["createdAt:desc"],
          populate: {
            supplier: {
              fields: ["name"],
            },
            warehouse_destination: {
              fields: ["name"],
            },
            purchase_orders_items: {
              fields: ["id", "purchasePrice"],
              populate: {
                order: {
                  fields: ["type"],
                },
              },
            },
            counting_group: {
              fields: ["id"],
            },
            users_permissions_user: {
              fields: ["id", "username"],
            },
          },
          filters: {
            ...(isChecked !== "true" && {
              id: {
                $in: purchaseOrderIds,
              },
            }),
            ...(status !== "all" && {
              status: {
                $eq: status,
              },
            }),
            ...(warehouse !== "all" && {
              warehouse_destination: {
                id: { $eq: warehouse },
              },
            }),
            ...(priceNeeded !== "all" && {
              $or: [
                {
                  status: {
                    $eq: "received",
                  },
                },
                {
                  status: {
                    $eq: "created",
                  },
                },
              ],
              purchase_orders_items: {
                purchasePrice: {
                  $eq: 0,
                },
                $or: [
                  {
                    order: {
                      type: {
                        $ne: "Dumy",
                      },
                    },
                  },
                  {
                    order: {
                      id: {
                        $null: true,
                      },
                    },
                  },
                ],
              },
            }),
            ...(supplier && {
              supplier: {
                name: {
                  $eq: supplier,
                },
              },
            }),
          },
        }
      );

      if (purchaseOrders.length) {
        let paginatedPurchaseOrder = {
          data: { paginatedPurchaseOrders: [] },
          meta: {
            pagination: {
              page: 0,
              pageSize: 0,
              pageCount: 0,
              total: 0,
            },
          },
        };

        if (purchaseOrders.length > pageSize) {
          const paginatedProducts = getPaginatedData({
            dataTobePaginated: purchaseOrders,
            page,
            pageSize,
          });
          paginatedPurchaseOrder.data.paginatedPurchaseOrders =
            paginatedProducts.paginatedProducts;
          const total = paginatedProducts.total;

          paginatedPurchaseOrder.meta.pagination = {
            page: parseInt(page),
            pageSize: parseInt(pageSize),
            pageCount: Math.ceil(total / parseInt(pageSize)),
            total,
          };
        } else {
          paginatedPurchaseOrder.data.paginatedPurchaseOrders = purchaseOrders;
          const total = purchaseOrders.length;
          paginatedPurchaseOrder.meta.pagination = {
            page: parseInt(page),
            pageSize: total,
            pageCount: Math.ceil(total / parseInt(pageSize)),
            total,
          };
        }

        ctx.body = paginatedPurchaseOrder;
      }
    },
  })
);
