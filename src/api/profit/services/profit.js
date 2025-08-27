const NetSalesVATMarginScheme = ({ orderAgreementsData, ctx }) => {
  let totalNetSalesVATSum = 0;
  let totalNetSalesVAT0Sum = 0;
  let totalNetSalesMarginSum = 0;
  let noPOITotalAmount = 0;
  let noPaymentTypeTotalAmount = 0;
  let returnsInTermsOfCurrentMonthOrders = 0;
  let returnsInTermsOfFutureMonthOrders = 0;
  orderAgreementsData.forEach((el) => {
    if (!el.line_item.purchase_orders_items.length) {
      const returnAgreementsOfSamePeriod = el.line_item.agreements.filter(
        (agreement) =>
          agreement.actionType === "RETURN" && agreement.lineType !== "SHIPPING"
      );
      if (returnAgreementsOfSamePeriod.length) {
        returnsInTermsOfCurrentMonthOrders += returnAgreementsOfSamePeriod
          .filter(
            (el) =>
              new Date(el.happenedAt) >= new Date(ctx.query.startDate) &&
              new Date(el.happenedAt) <= new Date(ctx.query.endDate)
          )
          .map((el) => el.totalPrice)
          .reduce((accumulator, currentValue) => accumulator + currentValue, 0);

        returnsInTermsOfFutureMonthOrders += returnAgreementsOfSamePeriod
          .filter(
            (el) => new Date(el.happenedAt) >= new Date(ctx.query.endDate)
          )
          .map((el) => el.totalPrice)
          .reduce((accumulator, currentValue) => accumulator + currentValue, 0);

        return;
      }
      noPOITotalAmount += el.totalPrice;
      return;
    } else {
      el.line_item.purchase_orders_items.forEach((item, i) => {
        if (i > 0) return;
        if (!item.payment_type) {
          noPaymentTypeTotalAmount += el.totalPrice;
          return;
        }
        if (item.payment_type === "VAT" || item.payment_type === "VAT0") {
          totalNetSalesVATSum += el.totalPrice / 1.21;
          return;
        } else if (item.payment_type === "MARGIN") {
          totalNetSalesMarginSum += el.totalPrice;
          return;
        }
      });
    }
  });

  return {
    totalNetSalesVATSum,
    totalNetSalesVAT0Sum,
    totalNetSalesMarginSum,
    noPOITotalAmount,
    noPaymentTypeTotalAmount,
    returnsInTermsOfCurrentMonthOrders,
    returnsInTermsOfFutureMonthOrders,
  };
};

const NetCostVATMarginScheme = ({ orderAgreementsData }) => {
  let totalNetCostVATSum = 0;
  let totalNetCostVAT0Sum = 0;
  let netCostNoPOITotalAmount = 0;
  orderAgreementsData.forEach((el) => {
    el.line_item.purchase_orders_items.forEach((item) => {
      if (item.payment_type === "VAT") {
        totalNetCostVATSum += item.purchasePrice / 1.21 + item.shipping_cost;
      } else if (item.payment_type === "VAT0") {
        totalNetCostVAT0Sum += item.purchasePrice + item.shipping_cost;
      }
    });
  });

  let totalNetCostMarginSum = 0;
  orderAgreementsData.forEach((el) => {
    el.line_item.purchase_orders_items.forEach((item) => {
      if (item.payment_type === "MARGIN") {
        totalNetCostMarginSum += item.purchasePrice + item.shipping_cost;
      }
    });
  });

  return {
    totalNetCostVATSum,
    totalNetCostVAT0Sum,
    totalNetCostMarginSum,
    netCostNoPOITotalAmount,
  };
};

const getLocationBasedData = async (
  orderAgreementsData,
  returnAgreementsData,
  warehouseLocations
) => {
  const POSBasedNetSales = {};
  const POSBasedReturns = {};
  const WebBasedNetSales = {};
  const WebBasedReturns = {};
  const remainingOrderOne = [];
  const remainingReturnOne = [];

  warehouseLocations.forEach((warehouse) => {
    if (warehouse.name) {
      POSBasedNetSales[warehouse.name] = 0;
      POSBasedReturns[warehouse.name] = 0;
      WebBasedNetSales[warehouse.name] = 0;
      WebBasedReturns[warehouse.name] = 0;
    }
  });

  // this is for pos based net sales
  for (let c1 = 0; c1 < orderAgreementsData.length; c1++) {
    const el = orderAgreementsData[c1];
    let orderLocation = "";
    if (!el?.line_item) {
      const orderData = await strapi.entityService.findMany(
        "api::order.order",
        {
          filters: {
            shopify_order_number: {
              $containsi: el?.orderNumber,
            },
          },
        }
      );
      if (orderData && orderData[0]?.pos_location) {
        orderLocation = orderData[0].pos_location;
      }
    } else {
      orderLocation = el.line_item.order.pos_location;
    }

    const location = orderLocation || el?.line_item?.order?.pos_location;
    if (POSBasedNetSales.hasOwnProperty(location)) {
      POSBasedNetSales[location] += parseFloat(el.totalPrice);
    } else if (!location) {
      remainingOrderOne.push(el);
    }
  }

  // this is for pos based returns
  for (let j = 0; j < returnAgreementsData.length; j++) {
    const el = returnAgreementsData[j];
    let orderLocation = "";
    if (!el?.line_item) {
      const orderData = await strapi.entityService.findMany(
        "api::order.order",
        {
          filters: {
            shopify_order_number: {
              $containsi: el?.orderNumber,
            },
          },
        }
      );
      if (orderData && orderData[0]?.pos_location) {
        orderLocation = orderData[0].pos_location;
      }
    } else {
      orderLocation = el.line_item.order.pos_location;
    }

    const location = orderLocation || el?.line_item?.order?.pos_location;
    if (POSBasedReturns.hasOwnProperty(location)) {
      POSBasedReturns[location] += parseFloat(el.totalPrice);
    } else if (!location) {
      remainingReturnOne.push(el);
    }
  }

  // this is for web based net sales
  for (let k = 0; k < remainingOrderOne.length; k++) {
    const el = remainingOrderOne[k];

    let orderLocation = "";
    if (!el?.line_item) {
      const orderData = await strapi.entityService.findMany(
        "api::order.order",
        {
          filters: {
            shopify_order_number: {
              $containsi: el?.orderNumber,
            },
          },
        }
      );
      if (orderData && orderData[0]?.location_name) {
        orderLocation = orderData[0].location_name;
      }
    } else {
      orderLocation = el?.line_item?.order?.location_name;
    }

    const location = orderLocation || el?.line_item?.order?.location_name;
    if (WebBasedNetSales.hasOwnProperty(location)) {
      WebBasedNetSales[location] += parseFloat(el?.totalPrice);
    }
  }

  // this is for web based returns
  for (let l = 0; l < remainingReturnOne.length; l++) {
    const el = remainingReturnOne[l];

    let orderLocation = "";
    if (!el?.line_item) {
      const orderData = await strapi.entityService.findMany(
        "api::order.order",
        {
          filters: {
            shopify_order_number: {
              $containsi: el?.orderNumber,
            },
          },
        }
      );
      if (orderData && orderData[0]?.location_name) {
        orderLocation = orderData[0].location_name;
      }
    } else {
      orderLocation = el?.line_item?.order?.location_name;
    }

    const location = orderLocation || el?.line_item?.order?.location_name;
    if (WebBasedReturns?.hasOwnProperty(location)) {
      WebBasedReturns[location] += parseFloat(el?.totalPrice);
    }
  }

  return {
    POSBasedNetSales,
    POSBasedReturns,
    WebBasedNetSales,
    WebBasedReturns,
  };
};

module.exports = {
  NetSalesVATMarginScheme,
  NetCostVATMarginScheme,
  getLocationBasedData,
};
