// @ts-nocheck
const dayjs = require("dayjs");
const isoWeek = require("dayjs/plugin/isoWeek");
const isBetween = require("dayjs/plugin/isBetween");
const isSameOrBefore = require("dayjs/plugin/isSameOrBefore");
dayjs.extend(isoWeek);
dayjs.extend(isBetween);
dayjs.extend(isSameOrBefore);

module.exports = {
  async getDeadStock(ctx) {
    const { product, productType, vendor, warehouse, sales } = ctx.query;

    const days = parseInt(ctx.query.days || "30", 10);
    const now = new Date();
    const thresholdDate = new Date(now);
    thresholdDate.setDate(now.getDate() - days);

    const variantFilters = {
      type: { $ne: "Custom Product" },
    };

    if (product) {
      variantFilters.product = {
        ...(variantFilters.product || {}),
        id: { $eq: +product },
      };
    }

    if (productType) {
      variantFilters.product = {
        ...(variantFilters.product || {}),
        productType: { $eq: productType },
      };
    }

    if (vendor) {
      variantFilters.product = {
        ...(variantFilters.product || {}),
        brand: { $eq: vendor },
      };
    }

    const variants = await strapi.entityService.findMany(
      "api::variant.variant",
      {
        filters: variantFilters,
        populate: {
          product: {
            fields: ["name", "productType"],
          },
          purchase_orders_items: {
            fields: ["updatedAt"],
            populate: {
              purchase_order: {
                fields: ["status", "receivedAt"],
              },
              order: {
                fields: ["id"],
              },
              line_item: {
                fields: ["id"],
              },
              warehouse_destination: {
                fields: ["id"],
              },
            },
          },
        },
        fields: ["id", "sku"],
      }
    );

    const warehouseDestination = warehouse
      ? await strapi.entityService.findOne(
          "api::warehouse-destination.warehouse-destination",
          +warehouse,
          {
            fields: ["name"],
          }
        )
      : null;

    const skus = variants.map((v) => v.sku);
    const lineItems = await strapi.entityService.findMany(
      "api::line-item.line-item",
      {
        filters: {
          sku: { $in: skus },
          ...(warehouseDestination && {
            fulfillmentLocation: { $eq: warehouseDestination.name },
          }),
          order: {
            type: { $notIn: ["Dumy", "Stock Adjustment"] },
          },
        },
        populate: {
          order: { fields: ["createdAtShopifyWithTime"] },
          agreements: { fields: ["actionType", "lineType", "quantity"] },
        },
        fields: ["id", "sku"],
      }
    );

    const lineItemsBySku = {};
    for (const item of lineItems) {
      if (!lineItemsBySku[item.sku]) {
        lineItemsBySku[item.sku] = [];
      }
      lineItemsBySku[item.sku].push(item);
    }

    let deadStock = [];
    for (const variant of variants) {
      const sku = variant.sku;
      const relevantLineItems = lineItemsBySku[sku] || [];

      let receivedPOIs = variant.purchase_orders_items.filter((poi) => {
        const status = poi?.purchase_order?.status;

        const createdAt = new Date(
          poi?.purchase_order?.receivedAt || poi.updatedAt
        );

        if (warehouse && poi.warehouse_destination.id !== +warehouse) {
          return false;
        }

        const daysInStock = Math.floor(
          (now - createdAt) / (1000 * 60 * 60 * 24)
        );
        if (status === "received" && daysInStock > days) {
        }
        return status === "received" && daysInStock > days;
      });

      const stock = variant.purchase_orders_items.filter(
        (el) =>
          !el.order &&
          !el.line_item &&
          el?.purchase_order?.status === "received"
      ).length;

      const filteredLineItems = relevantLineItems.filter((lineItem) => {
        const createdAt = new Date(lineItem?.order?.createdAtShopifyWithTime);
        const soldAt = Math.floor((now - createdAt) / (1000 * 60 * 60 * 24));
        const orders = lineItem.agreements
          .filter(
            (el) =>
              (el.actionType === "ORDER" || el.actionType === "UPDATE") &&
              el.lineType !== "SHIPPING"
          )
          .map((el) => el?.quantity)
          .reduce((a, b) => a + b, 0);

        const returns = lineItem.agreements
          .filter(
            (el) => el.actionType === "RETURN" && el.lineType !== "SHIPPING"
          )
          .map((el) => el?.quantity)
          .reduce((a, b) => a + b, 0);

        if (soldAt < days) {
          const sales = orders - returns;

          const deadStockFound = deadStock.find(
            (el) => el.variantId === variant.id
          );
          const filteredDeadStock = deadStock.filter(
            (el) => el.variantId !== variant.id
          );

          const deadStockData = {
            name: variant?.product?.name,
            sku: variant?.sku,
            productType: variant.product?.productType,
            sales: sales,
            variantId: variant.id,
            daysInStock: 0,
            stock,
          };

          if (deadStockFound) {
            const deadStockUpdatedData = {
              ...deadStockFound,
              sales: deadStockFound.sales + sales,
            };
            deadStock = [deadStockUpdatedData, ...filteredDeadStock];
          } else {
            deadStock.push(deadStockData);
          }
        }
        return soldAt < days;
      });

      for (const poi of receivedPOIs) {
        const receivedDate = new Date(
          poi?.purchase_order?.receivedAt || poi.updatedAt
        );
        const hasSalesAfter = !!poi.order;

        if (!hasSalesAfter) {
          const daysInStock = Math.floor(
            (now - receivedDate) / (1000 * 60 * 60 * 24)
          );

          const deadStockFound = deadStock.find(
            (el) => el.variantId === variant.id
          );
          const filteredDeadStock = deadStock.filter(
            (el) => el.variantId !== variant.id
          );

          const deadStockData = {
            name: variant?.product?.name,
            sku: variant?.sku,
            productType: variant.product?.productType,
            sales: 0,
            variantId: variant.id,
            daysInStock: daysInStock,
            stock,
          };

          if (deadStockFound) {
            const deadStockUpdatedData = {
              ...deadStockFound,
              daysInStock:
                deadStockFound.daysInStock < daysInStock
                  ? daysInStock
                  : deadStockFound.daysInStock,
              sales: deadStockFound.sales,
            };
            deadStock = [deadStockUpdatedData, ...filteredDeadStock];
          } else {
            deadStock.push(deadStockData);
          }
        }
      }
    }

    if (+sales) {
      deadStock = deadStock.filter((el) => el.sales === +sales);
    }

    ctx.body = deadStock.filter((el) => el.daysInStock > days);
  },

  async averageDaysInStockBeforeSale(ctx) {
    const { startDate, endDate, product, productType, vendor, warehouse } =
      ctx.query;

    const filters = {
      $and: [
        {
          order: {
            id: { $notNull: true },
            type: { $notIn: ["Dumy", "Stock Adjustment"] },
          },
        },
      ],
    };

    if (product) {
      filters.$and.push({
        variant: {
          product: {
            id: { $eq: +product },
          },
        },
      });
    }

    if (productType) {
      filters.$and.push({
        variant: {
          product: {
            productType: { $eq: productType },
          },
        },
      });
    }

    if (vendor) {
      filters.$and.push({
        variant: {
          product: {
            brand: { $eq: vendor },
          },
        },
      });
    }

    if (warehouse) {
      filters.$and.push({
        warehouse_destination: {
          id: { $eq: +warehouse },
        },
      });
    }

    const items = await strapi.entityService.findMany(
      "api::purchase-orders-item.purchase-orders-item",
      {
        filters,
        fields: ["createdAt", "linkedAt"],
        populate: {
          order: {
            fields: ["createdAtShopifyWithTime"],
          },
          purchase_order: {
            fields: ["receivedAt", "updatedAt"],
          },
        },
      }
    );

    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    const dayDiffs = items
      .map((item) => {
        const received = new Date(
          item?.purchase_order?.receivedAt || item?.createdAt
        );
        const sold = new Date(
          item?.linkedAt || item?.order?.createdAtShopifyWithTime
        );

        if ((start && sold < start) || (end && sold > end)) {
          return null;
        }

        const diff = Math.floor((sold - received) / (1000 * 60 * 60 * 24));
        return isNaN(diff) ? null : Math.abs(diff);
      })
      .filter(Boolean);

    const average = dayDiffs.length
      ? Math.round(dayDiffs.reduce((sum, d) => sum + d, 0) / dayDiffs.length)
      : 0;

    ctx.body = average;
  },

  async getStockDetailsGraphData(ctx) {
    const { product, productType, vendor, warehouse } = ctx.query;
    const today = new Date();
    const startDate = new Date(ctx.query.startDate);
    const endDate = new Date(ctx.query.endDate);

    today.setUTCHours(0, 0, 0, 0);
    startDate.setUTCHours(0, 0, 0, 0);
    endDate.setUTCHours(0, 0, 0, 0);

    const days = Array.from({ length: 366 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      if (d <= startDate || d >= endDate) return;
      return d;
    })
      .reverse()
      .filter((el) => el);

    const poItems = await strapi.entityService.findMany(
      "api::purchase-orders-item.purchase-orders-item",
      {
        filters: {
          variant: { id: { $notNull: true } },
          purchase_order: {
            status: { $eq: "received" },
          },
        },
        ...(product && {
          filters: {
            variant: { id: { $eq: +product } },
          },
        }),
        ...(warehouse && {
          filters: {
            warehouse_destination: { id: { $eq: +warehouse } },
          },
        }),
        fields: [
          "id",
          "createdAt",
          "purchasePrice",
          "shipping_cost",
          "payment_type",
        ],
        populate: {
          purchase_order: {
            fields: ["status", "receivedAt"],
          },
          variant: {
            fields: ["id", "sku"],
            populate: {
              product: {
                fields: ["name", "productType", "brand"],
              },
            },
          },
          order: {
            fields: ["createdAtShopifyWithTime", "id", "type", "createdAt"],
          },
          line_item: {
            fields: ["id"],
          },
        },
      }
    );

    const items = poItems
      .filter((item) => {
        if (
          productType &&
          item?.variant?.product?.product_type !== productType
        ) {
          return false;
        }

        if (vendor && item?.variant?.product?.brand !== vendor) {
          return false;
        }

        if (
          item?.order &&
          (item?.order?.type === "Dumy" ||
            item?.order?.type === "Stock Adjustment")
        ) {
          return false;
        }

        return true;
      })
      .map((item) => ({
        dateReceived: item.purchase_order?.receivedAt
          ? new Date(item.purchase_order.receivedAt).setUTCHours(0, 0, 0, 0)
          : new Date(item.createdAt).setUTCHours(0, 0, 0, 0),
        sold: !!item.order || !!item.line_item,
        soldDate:
          new Date(item.order?.createdAtShopifyWithTime).setUTCHours(
            0,
            0,
            0,
            0
          ) || new Date(item.order?.createdAt).setUTCHours(0, 0, 0, 0),
        purchasePrice: item.purchasePrice,
        shippingCost: item.shipping_cost || 0,
        paymentType: item.payment_type,
        variantId: item?.variant?.id,
      }));

    const dailyStock = days.map((date) => {
      const stock = items.filter((item) => {
        return (
          item.dateReceived <= date && (!item.soldDate || item.soldDate > date)
        );
      });

      const stockValue = stock
        .map((item) => {
          if (item.paymentType === "VAT") {
            return (item.purchasePrice + item.shippingCost) / 1.21;
          }
          return item.purchasePrice + item.shippingCost;
        })
        .reduce((a, b) => a + b, 0)
        .toFixed(2);
      const avgDailyPrice =
        stock.map((item) => item.purchasePrice).reduce((a, b) => a + b, 0) /
          stock.length || 0;
      return {
        date: date?.toISOString()?.split("T")?.[0],
        stockValue: +stockValue,
        avgDailyPrice: +avgDailyPrice.toFixed(2),
      };
    });

    ctx.body = {
      dailyStockValue: dailyStock.map((el) => ({
        date: el.date,
        value: el.stockValue,
      })),
      avgDailyPrice: dailyStock.map((el) => ({
        date: el.date,
        value: el.avgDailyPrice,
      })),
    };
  },
};
