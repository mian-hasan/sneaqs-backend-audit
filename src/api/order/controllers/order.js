// @ts-nocheck
"use strict";

/**
 * order controller
 */

const moment = require("moment");
const { createCoreController } = require("@strapi/strapi").factories;
const axios = require("axios");
const { baseUrl, orderCreatedAtShopify } = require("../../../constants");
const { Mutex } = require("async-mutex");

const mutex = new Mutex();

module.exports = createCoreController("api::order.order", ({ strapi }) => ({
  async deleteAll(ctx) {
    const data = await strapi.entityService.findMany("api::order.order");
    for (let i = 0; i < data.length; i++) {
      const el = data[i];
      const res = strapi.service("api::order.order").delete(el.id);
    }
    ctx.body = data;
  },

  async createOrUpdateOrdersInStrapiFromShopify(ctx) {
    // @ts-ignore
    const shopifyOrders = ctx.request.body;

    const createOrUpdateOrdersInStrapiFromShopifyLog =
      await strapi.entityService.create("api::order-logs.order-logs", {
        data: {
          reason: "Data given to create or update order",
          payload: { shopify_orders: shopifyOrders },
          happenedAt: new Date(),
          publishedAt: new Date(),
        },
      });

    let orderDetails = {};
    for (let i = 0; i < shopifyOrders.length; i++) {
      const shopifyOrder = shopifyOrders[i];

      const strapiOrder = await strapi.entityService.findMany(
        "api::order.order",
        {
          filters: {
            shopify_order_id: {
              $eq: shopifyOrder.orderId,
            },
          },
        }
      );

      const shopifyOrderData = {
        shopify_order_id: shopifyOrder.orderId,
        shopify_order_number: shopifyOrder.orderNumber,
        financial_status: shopifyOrder.financialStatus,
        fulfilment_status: shopifyOrder.fulfillmentStatus,
        total_price: shopifyOrder.totalPrice,
        createdAtShopify: moment(shopifyOrder.createdAt).format("YYYY-MM-DD"),
        location_id: shopifyOrder.fulfillmentOrders.location.id,
        location_name: shopifyOrder.fulfillmentOrders.location.name,
        returnStatus: shopifyOrder.returnStatus,
        pos_location: shopifyOrder.pos_location,
        type: shopifyOrder.type,
        shop: shopifyOrder.shop,
        createdAtShopifyWithTime: shopifyOrder.createdAtShopifyWithTime,
        sourceName: shopifyOrder.sourceName,
        cancelled: shopifyOrder.cancelled,
      };

      let strapiOrderId;
      if (strapiOrder.length > 0) {
        try {
          strapiOrderId = strapiOrder[0].id;

          const strapiOrderUpdateRes = await strapi.entityService.update(
            "api::order.order",
            strapiOrder[0].id,
            {
              data: {
                ...shopifyOrderData,
                type:
                  shopifyOrder.type === "Orders Migration"
                    ? "Orders Migration"
                    : "Order Update",
              },
            }
          );
          orderDetails = strapiOrderUpdateRes;

          const updateOrderLog = await strapi.entityService.create(
            "api::order-logs.order-logs",
            {
              data: {
                reason: "Order is Updated",
                payload: {
                  shopify_order_id: strapiOrder[0].id,
                  shopify_order_data: shopifyOrderData,
                },
                happenedAt: new Date(),
                publishedAt: new Date(),
              },
            }
          );
        } catch (error) {
          const updateOrderLog = await strapi.entityService.create(
            "api::order-logs.order-logs",
            {
              data: {
                reason: "Order Update Failed",
                payload: {
                  error: error,
                },
                happenedAt: new Date(),
                publishedAt: new Date(),
              },
            }
          );
        }
      } else {
        try {
          const strapiOrderCreateRes = await strapi.entityService.create(
            "api::order.order",
            {
              data: {
                ...shopifyOrderData,
                publishedAt: new Date(),
                type:
                  shopifyOrder.type === "Orders Migration"
                    ? "Orders Migration"
                    : "Order Create",
              },
            }
          );
          strapiOrderId = strapiOrderCreateRes.id;
          orderDetails = strapiOrderCreateRes;

          const createOrderLog = await strapi.entityService.create(
            "api::order-logs.order-logs",
            {
              data: {
                reason: "Order is Created",
                payload: {
                  shopify_order_data: shopifyOrderData,
                },
                happenedAt: new Date(),
                publishedAt: new Date(),
              },
            }
          );
        } catch (error) {
          const createOrderLog = await strapi.entityService.create(
            "api::order-logs.order-logs",
            {
              data: {
                reason: "Order Creation Failed",
                payload: {
                  error: error,
                },
                happenedAt: new Date(),
                publishedAt: new Date(),
              },
            }
          );
        }
      }

      if (shopifyOrder.customer) {
        const strapiCustomer = await strapi.entityService.findMany(
          "api::customer.customer",
          {
            filters: {
              order: {
                id: {
                  $eq: strapiOrderId,
                },
              },
            },
          }
        );

        const shopifyCustomerData = shopifyOrder.customer;

        if (strapiCustomer.length > 0) {
          try {
            const strapiCustomerUpdateRes = await strapi.entityService.update(
              "api::customer.customer",
              strapiCustomer[0].id,
              {
                data: { ...shopifyCustomerData, order: strapiOrder },
              }
            );

            const customerUpdateLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Customer is Updated",
                  payload: {
                    shopify_customer_data: shopifyCustomerData,
                    shopify_order_data: strapiOrder,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          } catch (error) {
            const customerUpdateLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Customer Update Failed",
                  payload: {
                    error: error,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          }
        } else {
          try {
            const strapiCustomerCreateRes = await strapi.entityService.create(
              "api::customer.customer",
              {
                data: {
                  ...shopifyCustomerData,
                  publishedAt: new Date(),
                  order: strapiOrder,
                },
              }
            );

            const createCustomerLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Customer is Created",
                  payload: {
                    shopify_customer_data: shopifyCustomerData,
                    shopify_order_data: strapiOrder,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          } catch (error) {
            const createCustomerLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Customer Creation Failed",
                  payload: {
                    error: error,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          }
        }
      }

      for (let i = 0; i < shopifyOrder.lineItems.length; i++) {
        const shopifyLineItem = shopifyOrder.lineItems[i];

        const shopifyLineItemData = {
          item_id: shopifyLineItem.item_id,
          quantity: shopifyLineItem.quantity,
          name: shopifyLineItem.name,
          sku: shopifyLineItem.sku,
          price: shopifyLineItem.price,
          product_id: shopifyLineItem.product_id,
          size: shopifyLineItem.size,
          title: shopifyLineItem.title,
          image_url: shopifyLineItem.image,
          variant_id: shopifyLineItem.variant_id,
          order: strapiOrderId,
          shop: shopifyOrder.shop,
          fulfillmentLocation: shopifyLineItem.fulfillmentLocation,
          fulfillmentStatus: shopifyLineItem.fulfillmentStatus,
        };

        const strapiLineItem = await strapi.entityService.findMany(
          "api::line-item.line-item",
          {
            filters: {
              item_id: {
                $eq: shopifyLineItem.item_id,
              },
            },
          }
        );

        if (strapiLineItem.length > 0) {
          try {
            const strapiLineItemUpdateRes = await strapi.entityService.update(
              "api::line-item.line-item",
              strapiLineItem[0].id,
              {
                data: shopifyLineItemData,
              }
            );
            const updateLineItemLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Line Item Updated",
                  payload: {
                    strapi_line_item_id: strapiLineItem[0].id,
                    shopify_line_item_data: shopifyLineItemData,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          } catch (error) {
            const updateLineItemLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Line Item Update Failed ",
                  payload: {
                    error: error,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          }
        } else {
          try {
            const strapiLineItemCreateRes = await strapi.entityService.create(
              "api::line-item.line-item",
              {
                data: {
                  ...shopifyLineItemData,
                  publishedAt: new Date(),
                },
              }
            );
            const createLineItemLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Line Item Created",
                  payload: {
                    shopify_line_item_data: shopifyLineItemData,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          } catch (error) {
            const createLineItemLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Line Item Creation Failed",
                  payload: {
                    error: error,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          }
        }
      }

      for (let i = 0; i < shopifyOrder.agreements.length; i++) {
        const shopifyAgreement = shopifyOrder.agreements[i];

        const strapiAgreementLineItem = await strapi.entityService.findMany(
          "api::line-item.line-item",
          {
            filters: {
              item_id: {
                $eq: shopifyAgreement.lineItemId,
              },
            },
          }
        );

        const shopifyAgreementData = {
          actionType: shopifyAgreement.actionType,
          totalPrice: shopifyAgreement.totalPrice,
          discountPrice: shopifyAgreement.discountPrice,
          happenedAt: shopifyAgreement.happenedAt,
          saleId: shopifyAgreement.saleId,
          lineType: shopifyAgreement.lineType,
          orderNumber: shopifyAgreement.orderNumber,
          quantity: shopifyAgreement.quantity,
          source: shopifyAgreement.source,
          line_item: strapiAgreementLineItem?.[0]?.id,
        };

        const strapiAgreement = await strapi.entityService.findMany(
          "api::agreement.agreement",
          {
            filters: {
              saleId: {
                $eq: shopifyAgreement.saleId,
              },
            },
          }
        );

        if (strapiAgreement.length > 0) {
          try {
            const strapiAgreementUpdateRes = await strapi.entityService.update(
              "api::agreement.agreement",
              strapiAgreement[0].id,
              {
                data: {
                  ...shopifyAgreementData,
                  source:
                    shopifyAgreement.source === "Orders Migration"
                      ? "Orders Migration"
                      : "Order Update",
                },
              }
            );
            const updateAgreementLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Agreement Updated",
                  payload: {
                    strapi_agreement_id: strapiAgreement[0].id,
                    shopify_agreement_data: shopifyAgreementData,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          } catch (error) {
            const updateAgreementLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Agreement Update Failed",
                  payload: {
                    error: error,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          }
        } else {
          try {
            const strapiAgreementCreateRes = await strapi.entityService.create(
              "api::agreement.agreement",
              {
                data: {
                  ...shopifyAgreementData,
                  publishedAt: new Date(),
                  source:
                    shopifyAgreement.source === "Orders Migration"
                      ? "Orders Migration"
                      : "Order Create",
                },
              }
            );
            const createAgreementLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Agreement Created",
                  payload: {
                    shopify_agreement_data: shopifyAgreementData,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          } catch (error) {
            const createAgreementLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Agreement Creation Failed",
                  payload: {
                    error: error,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          }
        }
      }
    }

    ctx.body = orderDetails;
    return orderDetails;
  },

  async releaseReturnedStock(ctx) {
    const { orderId } = ctx.query;

    const orderDetails = await strapi.entityService.findOne(
      "api::order.order",
      orderId,
      {
        populate: {
          line_items: {
            fields: "*",
            populate: {
              agreements: {
                fields: "*",
              },
              purchase_orders_items: {
                fields: "*",
              },
            },
          },
        },
      }
    );

    const orderReleaseIdLog = await strapi.entityService.create(
      "api::order-logs.order-logs",
      {
        data: {
          reason: "Release Returned Stock Triggered",
          payload: {
            order_id: orderId,
            order_data: orderDetails,
          },
          happenedAt: new Date(),
          publishedAt: new Date(),
        },
      }
    );

    for (let i = 0; i < orderDetails.line_items.length; i++) {
      const lineItem = orderDetails.line_items[i];

      let returnAgreements = [];
      for (let c1 = 0; c1 < lineItem.agreements.length; c1++) {
        const agreement = lineItem.agreements[c1];
        if (
          agreement.actionType === "RETURN" &&
          agreement.lineType !== "SHIPPING"
        ) {
          returnAgreements.push(agreement);
        }
      }

      if (returnAgreements.length > 0) {
        const returnsQuantity = Math.abs(
          returnAgreements
            .map((agreement) => agreement.quantity)
            .reduce((a, b) => a + b)
        );

        const stockQuantityToBeReleased = Math.abs(
          lineItem.quantity -
            lineItem.purchase_orders_items.length -
            returnsQuantity
        );
        let returnedPOI = [];
        for (let c1 = 0; c1 < stockQuantityToBeReleased; c1++) {
          const poItem = lineItem.purchase_orders_items[c1];

          if (!poItem) continue;
          returnedPOI.push({
            id: poItem.id,
            linkedAt: poItem.linkedAt,
            releasedAt: String(new Date()),
          });
          try {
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

            const poItemUpdateLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Purchase Order Updated",
                  payload: {
                    purchase_order_item_id: poItem.id,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          } catch (error) {
            const poItemUpdateLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Purchase Order Update Failed",
                  payload: {
                    error: error,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          }
        }
        if (lineItem.returnedPOI) {
          try {
            const lineItemUpdateRes = await strapi.entityService.update(
              "api::line-item.line-item",
              lineItem.id,
              {
                data: {
                  returnedPOI: [...returnedPOI, ...lineItem.returnedPOI],
                },
              }
            );
            const returnedPOILineItemUpdateLog =
              await strapi.entityService.create("api::order-logs.order-logs", {
                data: {
                  reason: "Updated returnedPOI for Line Item",
                  payload: {
                    id: lineItem.id,
                    returnedPOI: [...returnedPOI, ...lineItem.returnedPOI],
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              });
          } catch (error) {
            const returnedPOILineItemUpdateLog =
              await strapi.entityService.create("api::order-logs.order-logs", {
                data: {
                  reason: "Updating returnedPOI for Line Item Failed",
                  payload: {
                    error: error,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              });
            console.log(error);
          }
        } else {
          try {
            const lineItemUpdateRes = await strapi.entityService.update(
              "api::line-item.line-item",
              lineItem.id,
              {
                data: {
                  returnedPOI: returnedPOI,
                },
              }
            );
            const returnedPOILineItemUpdateLog =
              await strapi.entityService.create("api::order-logs.order-logs", {
                data: {
                  reason: "Updated returnedPOI for Line Item",
                  payload: {
                    id: lineItem.id,
                    returnedPOI: returnedPOI,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              });
          } catch (error) {
            const returnedPOILineItemUpdateLog =
              await strapi.entityService.create("api::order-logs.order-logs", {
                data: {
                  reason: "Updating returnedPOI for Line Item Failed",
                  payload: {
                    error: error,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              });
            console.log(error);
          }
        }
      }
    }

    return orderDetails;
  },

  async changeLinkingIfFulfillmentLocationChanges(ctx) {
    const orderData = ctx.request.body;
    const strapiOrderData = await strapi.entityService.findMany(
      "api::order.order",
      {
        filters: {
          shopify_order_id: {
            $eq: orderData.orderId,
          },
        },
        populate: {
          line_items: {
            fields: "*",
            populate: {
              purchase_orders_items: {
                fields: "id",
                populate: {
                  warehouse_destination: {
                    fields: "*",
                  },
                },
              },
            },
          },
        },
      }
    );
    if (strapiOrderData.length === 0) return;

    let lineItemsWithNewFulfillmentLocations = [];
    for (let i = 0; i < orderData.lineItems.length; i++) {
      const lineItem = orderData.lineItems[i];
      const strapiLineItem = strapiOrderData[0].line_items[i];

      if (
        strapiLineItem?.fulfillmentLocation &&
        lineItem.fulfillmentLocation !== strapiLineItem?.fulfillmentLocation
      ) {
        if (
          strapiLineItem.purchase_orders_items.length === 0 ||
          !strapiLineItem.fulfillmentLocation
        )
          return;

        let stockWithDifferentLocation = [];

        for (let i = 0; i < strapiLineItem.purchase_orders_items.length; i++) {
          const poItem = strapiLineItem.purchase_orders_items[i];

          if (
            strapiLineItem.fulfillmentLocation !==
            poItem.warehouse_destination.name
          ) {
            stockWithDifferentLocation.push(poItem);
          }
        }

        if (stockWithDifferentLocation.length === 0) return;

        const availableStock = await strapi
          .controller("api::variant.variant")
          .getStock({
            query: {
              sku: strapiLineItem.sku,
              location: strapiLineItem.fulfillmentLocation,
            },
          });

        if (availableStock.length === 0) return;

        for (let i = 0; i < stockWithDifferentLocation.length; i++) {
          const poItem = stockWithDifferentLocation[i];
          const stock = availableStock[i];
          const releaseStockRes = await strapi.entityService.update(
            "api::purchase-orders-item.purchase-orders-item",
            poItem.id,
            {
              data: {
                order: null,
                line_item: null,
              },
            }
          );
          const linkCorrectStockRes = await strapi.entityService.update(
            "api::purchase-orders-item.purchase-orders-item",
            stock.id,
            {
              data: {
                order: strapiOrderData[0].id,
                line_item: strapiLineItem.id,
              },
            }
          );
        }
      }
    }
    return;
  },

  async orderWebhook(ctx) {
    return mutex.runExclusive(async () => {
      try {
        const shopifyOrderId = ctx.request.body.id;
        const shop = ctx.query.shop;
        const { data: shopifyOrderData } = await axios.post(
          `${baseUrl}/graphgqlShopify/singleOrder`,
          {
            id: shopifyOrderId,
            shopUrl: process.env.SHOP_URL,
            apikey: process.env.API_KEY,
          }
        );

        const shopifyOrderLog = await strapi.entityService.create(
          "api::order-logs.order-logs",
          {
            data: {
              reason: "Order made in Shopify",
              payload: {
                shop: shop,
                shopify_order_id: shopifyOrderId,
                shopify_order_data: shopifyOrderData,
              },
              happenedAt: new Date(),
              publishedAt: new Date(),
            },
          }
        );

        const triggerRes = await strapi.entityService.create(
          "api::webhook-trigger-log.webhook-trigger-log",
          {
            data: {
              type: "Order Webhook",
              triggeredAt: String(new Date()),
              payload: JSON.stringify(shopifyOrderData),
            },
          }
        );
        const fulfillments =
          shopifyOrderData?.order?.fulfillments?.filter(
            (fulfillment) => fulfillment?.status === "SUCCESS"
          ) || [];

        let fulfillmentLineItems = [];
        for (let i = 0; i < fulfillments.length; i++) {
          const fulfillment = fulfillments[i];
          for (
            let c1 = 0;
            c1 < fulfillment.fulfillmentLineItems.nodes.length;
            c1++
          ) {
            const fulfillmentLineItem =
              fulfillment.fulfillmentLineItems.nodes[c1];
            fulfillmentLineItems.push({
              ...fulfillmentLineItem,
              location: fulfillment.location,
              status: fulfillment.status,
            });
          }
        }

        const newShopifyOrdersDataStructure = [
          {
            orderId: shopifyOrderData.order.id,
            orderNumber: `${shopifyOrderData.order.name}-${shop}`,
            financialStatus: shopifyOrderData.order.displayFinancialStatus,
            fulfillmentStatus: shopifyOrderData.order.displayFulfillmentStatus,
            totalPrice: shopifyOrderData.order.totalPriceSet?.shopMoney?.amount,
            returnStatus: shopifyOrderData.order.returnStatus,
            sourceName: shopifyOrderData.order.sourceName,
            pos_location: shopifyOrderData.order?.retailLocation?.name,
            shop: shop,
            type: "Order Webhook",
            cancelled: shopifyOrderData?.order?.cancelledAt ? true : false,
            fulfillmentOrders: {
              location: {
                id: shopifyOrderData.order.fulfillmentOrders?.nodes?.[0]
                  ?.assignedLocation?.location?.id,
                name: shopifyOrderData.order.fulfillmentOrders?.nodes?.[0]
                  ?.assignedLocation?.location?.name,
              },
            },
            createdAt: shopifyOrderData.order.createdAt,
            createdAtShopifyWithTime: shopifyOrderData.order.createdAt,
            customer: shopifyOrderData.order.customer
              ? shopifyOrderData.order.customer?.email ||
                shopifyOrderData.order.customer?.firstName ||
                shopifyOrderData.order.customer?.lastName ||
                shopifyOrderData.order.customer?.defaultAddress
                ? {
                    email: shopifyOrderData.order.customer?.email,
                    name: shopifyOrderData.order.customer?.firstName
                      ? `${shopifyOrderData.order.customer?.firstName} ${shopifyOrderData.order.customer?.lastName}`
                      : null,
                    address1:
                      shopifyOrderData.order.customer?.defaultAddress?.address1,
                    address2:
                      shopifyOrderData.order.customer?.defaultAddress?.address2,
                    city: shopifyOrderData.order.customer?.defaultAddress?.city,
                    country:
                      shopifyOrderData.order.customer?.defaultAddress?.country,
                    phone:
                      shopifyOrderData.order.customer?.defaultAddress?.phone,
                    zip: shopifyOrderData.order.customer?.defaultAddress?.zip,
                  }
                : null
              : null,
            lineItems: shopifyOrderData.order.lineItems?.nodes?.map((item) => {
              const fulfillmentLineItem =
                fulfillmentLineItems.length > 0
                  ? fulfillmentLineItems.find(
                      (fulfillment) => fulfillment?.lineItem?.id === item?.id
                    )
                  : {};

              return {
                item_id: item?.id,
                name: item?.name,
                title: item?.title,
                quantity: item?.quantity,
                product_id: item?.product?.id,
                variant_id: item?.variant?.id,
                price: item?.originalUnitPriceSet?.shopMoney?.amount,
                size: item?.variantTitle,
                sku: item?.sku,
                image: item?.image?.url,
                fulfillmentLocation: fulfillmentLineItem?.location?.name,
                fulfillmentStatus: fulfillmentLineItem?.status,
              };
            }),
            agreements: shopifyOrderData.order.agreements?.nodes?.flatMap(
              (agreement) =>
                agreement?.sales?.edges?.map((sale) => {
                  return {
                    saleId: sale?.node?.id,
                    happenedAt: agreement?.happenedAt,
                    actionType: sale?.node?.actionType,
                    quantity: sale?.node?.quantity,
                    lineType: sale?.node?.lineType,
                    totalPrice: sale?.node?.totalAmount?.shopMoney?.amount,
                    discountPrice:
                      sale?.node?.totalDiscountAmountAfterTaxes?.shopMoney
                        ?.amount,
                    lineItemId: sale?.node?.lineItem?.id,
                    orderNumber: shopifyOrderData.order.name,
                    source: "Order Webhook",
                  };
                })
            ),
          },
        ];

        const changedLinking =
          await this.changeLinkingIfFulfillmentLocationChanges({
            request: {
              body: newShopifyOrdersDataStructure[0],
            },
          });

        const orderDetails = await this.createOrUpdateOrdersInStrapiFromShopify(
          {
            request: {
              body: newShopifyOrdersDataStructure,
            },
          }
        );

        const returnAgreements =
          shopifyOrderData.order.agreements?.nodes?.flatMap((agreement) =>
            agreement?.sales?.edges?.filter(
              (sale) =>
                sale?.node?.actionType === "RETURN" &&
                sale?.node?.lineType !== "SHIPPING"
            )
          );

        if (returnAgreements.length > 0) {
          try {
            const orderRes = await strapi.entityService.update(
              "api::order.order",
              orderDetails.id,
              {
                data: {
                  returnStatus: shopifyOrderData.order.returnStatus,
                  type: "Order Return",
                },
              }
            );

            const orderStatusChangeLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Order Return Status Changed",
                  payload: {
                    order_id: orderDetails.id,
                    return_status: shopifyOrderData.order.returnStatus,
                    type: "Order Return",
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          } catch (error) {
            const orderStatusChangeLog = await strapi.entityService.create(
              "api::order-logs.order-logs",
              {
                data: {
                  reason: "Order Return Status Change Failed",
                  payload: {
                    error: error,
                  },
                  happenedAt: new Date(),
                  publishedAt: new Date(),
                },
              }
            );
          }

          const res = await this.releaseReturnedStock({
            query: {
              orderId: orderDetails.id,
            },
          });
        }
        const backOrderLinkingRes = await strapi
          .controller("api::purchase-order.purchase-order")
          .backOrderLinking({
            request: {
              body: {
                data: {
                  ids: [],
                  orderId: orderDetails?.id,
                },
              },
            },
            query: {
              source: "Order Webhook",
            },
          });

        const backOrderLinkingOrderLog = await strapi.entityService.create(
          "api::order-logs.order-logs",
          {
            data: {
              reason: "Back order linking is done",
              payload: backOrderLinkingRes,
              happenedAt: new Date(),
              publishedAt: new Date(),
            },
          }
        );

        ctx.body = orderDetails;
      } catch (error) {
        const res = await strapi.entityService.create(
          "api::webhook-log.webhook-log",
          {
            data: {
              publishedAt: new Date(),
              reason: JSON.stringify(error),
              source: "Order Return Webhook",
            },
          }
        );
      }
    });
  },

  async unaccountedOrders(ctx) {
    const allOrders = await strapi.entityService.findMany(
      "api::order.order",
      ctx.query
    );

    let newOrders = [];
    for (let i = 0; i < allOrders.length; i++) {
      const order = allOrders[i];

      let newLineItems = [];
      // @ts-ignore
      for (let i = 0; i < order.line_items.length; i++) {
        // @ts-ignore
        const lineItem = order.line_items[i];

        if (lineItem.quantity > lineItem.purchase_orders_items.length) {
          const returnFound = lineItem.agreements
            .filter(
              (el) => el.actionType === "RETURN" && el.lineType === "PRODUCT"
            )
            .map((el) => el.quantity)
            .reduce((a, b) => a + b, 0);

          if (lineItem.quantity !== Math.abs(returnFound)) {
            newLineItems.push(lineItem);
          }
        }
      }

      if (newLineItems.length > 0) {
        newOrders.push({ ...order, line_items: newLineItems });
      }
    }
    ctx.body = newOrders;
  },

  async getOverviewOrders(ctx) {
    const orders = await strapi.entityService.findMany("api::order.order", {
      filters: {
        createdAtShopify: { $gte: orderCreatedAtShopify },
        type: { $ne: "Dumy" },
        $or: [
          {
            fulfilment_status: {
              $eq: "UNFULFILLED",
            },
          },
          {
            purchase_orders_items: {
              id: {
                $null: true,
              },
            },
          },
        ],
      },
      populate: {
        line_items: {
          fields: "*",
          populate: {
            agreements: {
              fields: "*",
            },
            purchase_orders_items: {
              fields: "id",
            },
          },
        },
        customer: {
          fields: "*",
        },
      },
    });

    let unFulfilledOrders = [];
    let unSourcedOrders = [];
    for (let i = 0; i < orders.length; i++) {
      const order = orders[i];

      if (order.cancelled) continue;

      for (let c1 = 0; c1 < order.line_items.length; c1++) {
        const lineItem = order.line_items[c1];

        const returnAgreementsFound = lineItem.agreements.find(
          (el) => el.actionType === "RETURN"
        );
        if (returnAgreementsFound) continue;
        const stock = await strapi
          .controller("api::warehouse-destination.warehouse-destination")
          .countStock({
            query: {
              filters: {
                order: {
                  id: {
                    $null: true,
                  },
                },
                line_item: {
                  id: {
                    $null: true,
                  },
                },
                sku: {
                  $eq: lineItem.sku,
                },
                purchase_order: {
                  status: {
                    $eq: "received",
                  },
                },
              },
            },
          });

        if (
          (stock > 0 || lineItem.purchase_orders_items.length > 0) &&
          order.fulfilment_status === "UNFULFILLED"
        ) {
          const orderFound = unFulfilledOrders.find((el) => el.id === order.id);
          if (!orderFound) {
            unFulfilledOrders.push(order);
          }
        } else if (stock === 0) {
          const orderFound = unSourcedOrders.find((el) => el.id === order.id);
          if (!orderFound) {
            unSourcedOrders.push(order);
          }
        }
      }
    }

    ctx.body = {
      unFulfilledOrders,
      unSourcedOrders,
    };
  },
}));
