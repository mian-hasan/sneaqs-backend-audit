const axios = require("axios");
const moment = require("moment");

module.exports = {
  // manageStock: {
  //   task: async ({ strapi }) => {
  //     try {
  //       axios.get("https://sneaqs-2df072286877.herokuapp.com/api/adjust-stock");
  //     } catch (error) {
  //       console.log("🔥💸🌏:::::>>>>error", error);
  //     }
  //   },
  //   options: {
  //     rule: "0 3 * * *",
  //   },
  // },
  // managePurchaseOrders: {
  //   task: async ({ strapi }) => {
  //     const oneHourAgo = moment(new Date(Date.now() - 60 * 60 * 1000)).format(
  //       "YYYY-MM-DDTHH:mm:ss.SSS"
  //     );
  //     const query = {
  //       filters: {
  //         createdAt: {
  //           $lt: oneHourAgo,
  //         },
  //         purchase_orders_items: {
  //           id: {
  //             $null: true,
  //           },
  //         },
  //       },
  //       populate: "*",
  //     };
  //     const purchaseOrders = await strapi.entityService.findMany(
  //       "api::purchase-order.purchase-order",
  //       query
  //     );
  //     for (let i = 0; i < purchaseOrders.length; i++) {
  //       const order = purchaseOrders[i];
  //       const res = await strapi.entityService.delete(
  //         "api::purchase-order.purchase-order",
  //         order.id
  //       );
  //     }
  //   },
  //   options: {
  //     rule: "0 * * * *",
  //   },
  // },
};
