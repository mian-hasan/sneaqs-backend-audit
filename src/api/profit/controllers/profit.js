// @ts-nocheck
const {
  NetSalesVATMarginScheme,
  NetCostVATMarginScheme,
  getLocationBasedData,
} = require("../services/profit");

module.exports = {
  async calculateProfit(ctx) {
    try {
      const allOrders = await strapi.entityService.findMany(
        "api::order.order",
        {
          populate: {
            line_items: {
              fields: ["quantity", "price", "discountPrice", "sku"],
              populate: {
                purchase_orders_items: {
                  fields: [
                    "id",
                    "payment_type",
                    "purchasePrice",
                    "shipping_cost",
                  ],
                  populate: {
                    line_item: {
                      fields: ["price"],
                      populate: {
                        agreements: {
                          fields: [
                            "actionType",
                            "lineType",
                            "quantity",
                            "discountPrice",
                          ],
                        },
                      },
                    },
                  },
                },
                agreements: {
                  fields: [
                    "actionType",
                    "lineType",
                    "quantity",
                    "discountPrice",
                  ],
                },
              },
            },
          },
          filters: {
            ...(ctx.query.filters && {
              shop: ctx.query.filters.shop,
            }),
            financial_status: {
              $notContainsi: "Dumy",
            },
            ...(ctx.query.startDate &&
              ctx.query.endDate && {
                createdAtShopify: {
                  $gte: ctx.query.startDate,
                  $lte: ctx.query.endDate,
                },
              }),
            ...(ctx.query.locationValue !== "select" && {
              location_name: {
                $eq: ctx.query.locationValue,
              },
            }),
          },
        }
      );

      const allAgreementsData = await strapi.entityService.findMany(
        "api::agreement.agreement",
        {
          filters: {
            happenedAt: {
              $gte: ctx.query.startDate,
              $lte: ctx.query.endDate,
            },
            line_item: {
              ...(ctx.query.locationValue !== "select" && {
                fulfillmentLocation: {
                  $eq: ctx.query.locationValue,
                },
              }),
            },
          },
          populate: {
            line_item: {
              populate: {
                order: {
                  fields: ["*"],
                },
                agreements: {
                  populate: "*",
                },
                purchase_orders_items: {
                  fields: ["*"],
                },
              },
            },
          },
        }
      );

      const warehouseLocations = await strapi.entityService.findMany(
        "api::warehouse-destination.warehouse-destination"
      );

      const orderAgreementsData = allAgreementsData.filter(
        (el) =>
          (el.actionType === "ORDER" || el.actionType === "UPDATE") &&
          el.lineType !== "SHIPPING" &&
          el.lineType !== "FEE"
      );

      const returnAgreementsData = allAgreementsData.filter(
        (el) => el.actionType === "RETURN" && el.lineType !== "SHIPPING"
      );

      const shippingAgreementsData = allAgreementsData.filter(
        (el) => el.lineType === "SHIPPING"
      );

      const agreementsWithoutShipping = allAgreementsData.filter(
        (el) => el.lineType !== "SHIPPING"
      );

      const {
        POSBasedNetSales,
        POSBasedReturns,
        WebBasedNetSales,
        WebBasedReturns,
      } = await getLocationBasedData(
        orderAgreementsData,
        returnAgreementsData,
        warehouseLocations
      );

      let netProfit = 0;

      orderAgreementsData.forEach((agreement) => {
        console.log("Agreement:", agreement);
        agreement.line_item.purchase_orders_items.forEach((item, i) => {
          let salePrice = agreement.totalPrice;
          if (i > 0) salePrice = 0;
          const purchasePrice = item.purchasePrice + item.shipping_cost;
          const paymentType = item.payment_type;

          if (paymentType === "VAT") {
            const vatprofit =
              salePrice / 1.21 -
              (item.purchasePrice / 1.21 + item.shipping_cost);
            netProfit += vatprofit;
          } else if (paymentType === "MARGIN") {
            const marginProfit = (salePrice - purchasePrice) / 1.21;
            netProfit += marginProfit;
          } else if (paymentType === "VAT0") {
            const vat0Profit = salePrice / 1.21 - purchasePrice;
            netProfit += vat0Profit;
          }
        });
      });

      const netCost = orderAgreementsData
        .flatMap((el) => el?.line_item?.purchase_orders_items)
        .flatMap((el) => el?.purchasePrice + el?.shipping_cost)
        .reduce((acc, curr) => acc + curr, 0);

      const grossSales = orderAgreementsData
        .map((el) => el.totalPrice + el.discountPrice)
        .reduce((accumulator, currentValue) => accumulator + currentValue, 0);

      const {
        noPOITotalAmount,
        noPaymentTypeTotalAmount,
        totalNetSalesMarginSum,
        totalNetSalesVATSum,
        returnsInTermsOfCurrentMonthOrders,
        returnsInTermsOfFutureMonthOrders,
      } = NetSalesVATMarginScheme({
        orderAgreementsData: orderAgreementsData,
        ctx: ctx,
      });
      const {
        totalNetCostMarginSum,
        totalNetCostVAT0Sum,
        totalNetCostVATSum,
        netCostNoPOITotalAmount,
      } = NetCostVATMarginScheme({ orderAgreementsData: orderAgreementsData });

      const discounts = orderAgreementsData
        .map((el) => el.discountPrice)
        .reduce((accumulator, currentValue) => accumulator + currentValue, 0);

      const returnQuantity = returnAgreementsData
        .map((el) => el.quantity)
        .reduce((accumulator, currentValue) => accumulator + currentValue, 0);

      const returns = returnAgreementsData
        .map((el) => el.totalPrice)
        .reduce((accumulator, currentValue) => accumulator + currentValue, 0);

      const netSales = grossSales - discounts - Math.abs(returns);

      const productSoldQuantity = allOrders
        .flatMap((el) => el?.line_items)
        .map((el) => el.quantity)
        ?.reduce((accumulator, currentValue) => accumulator + currentValue, 0);

      const totalLineItems = allOrders
        .flatMap((el) => el?.line_items)
        .filter((el) => el.purchase_orders_items.length < el.quantity)
        .map((el) => el.quantity - el.purchase_orders_items.length)
        .reduce((a, b) => a + b, 0);

      const totalLineItemsAgreements = allOrders
        .flatMap((el) => el?.line_items)
        .filter((el) => el.purchase_orders_items.length < el.quantity)
        .flatMap((item) => item.agreements)
        .filter(
          (el) => el?.actionType === "RETURN" && el?.lineType === "PRODUCT"
        )
        .map((el) => el.quantity)
        .reduce((a, b) => a + b, 0);

      const unaccountedItems =
        totalLineItems - Math.abs(totalLineItemsAgreements);

      //Gets data that have no Purchase Price and Payment Type
      const inCompletePurchaseOrderItems = allOrders
        .flatMap((el) => el?.line_items)
        .flatMap((el) => el?.purchase_orders_items)
        .filter((el) => !el.purchasePrice || !el.payment_type).length;

      const totalShipping = shippingAgreementsData
        .map((el) => el.totalPrice)
        ?.reduce((accumulator, currentValue) => accumulator + currentValue, 0);

      ctx.body = {
        netProfit: +netProfit.toFixed(2),
        productsSold: productSoldQuantity,
        grossSales: +grossSales.toFixed(2),
        netSales: +netSales.toFixed(2),
        unaccountedItems: Math.abs(unaccountedItems),
        totalOrders: allOrders.length,
        netCost: +netCost.toFixed(2),
        returnAmount: +Math.abs(returns).toFixed(2),
        returnQuantity: +Math.abs(returnQuantity),
        totalDiscountPrice: +discounts.toFixed(2),
        totalShipping: +totalShipping.toFixed(2),
        inCompletePurchaseOrderItems,
        marginSchemeNetSales: totalNetSalesMarginSum.toFixed(2),
        vatSchemeNetSales: totalNetSalesVATSum.toFixed(2),
        vatSchemeNetCost: totalNetCostVATSum.toFixed(2),
        vat0SchemeNetCost: totalNetCostVAT0Sum.toFixed(2),
        marginSchemeNetCost: totalNetCostMarginSum.toFixed(2),
        noPOITotalAmount: noPOITotalAmount.toFixed(2),
        returnsInTermsOfCurrentMonthOrders: Math.abs(
          returnsInTermsOfCurrentMonthOrders
        ).toFixed(2),
        returnsInTermsOfFutureMonthOrders: Math.abs(
          returnsInTermsOfFutureMonthOrders
        ).toFixed(2),
        returnsNotInTermsOfCurrentMonthOrder: Math.abs(
          Math.abs(returnsInTermsOfCurrentMonthOrders) - Math.abs(returns)
        ).toFixed(2),
        noPaymentTypeTotalAmount: noPaymentTypeTotalAmount.toFixed(2),
        netCostNoPOITotalAmount: netCostNoPOITotalAmount.toFixed(2),
        POSBasedNetSales: POSBasedNetSales,
        POSBasedReturns: POSBasedReturns,
        WebBasedNetSales: WebBasedNetSales,
        WebBasedReturns: WebBasedReturns,
      };
    } catch (error) {
      console.log("🔥💸🌏:::::>>>>", error);
    }
  },
};
