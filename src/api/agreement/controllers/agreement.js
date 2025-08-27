"use strict";

/**
 * agreement controller
 */

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController(
  "api::agreement.agreement",
  ({ strapi }) => ({
    async getAllAgreements(ctx) {
      const { actionType, startDate, endDate, locationValue, lineType } =
        ctx.query;
      const agreements = await strapi.entityService.findMany(
        "api::agreement.agreement",
        {
          filters: {
            ...(actionType && {
              actionType: {
                $eq: actionType,
              },
            }),
            ...(lineType && {
              lineType: {
                $eq: lineType,
              },
            }),
            ...(startDate &&
              endDate && {
                happenedAt: {
                  $gte: startDate,
                  $lte: endDate,
                },
              }),
            ...(locationValue !== "select" && {
              line_item: {
                fulfillmentLocation: {
                  $eq: locationValue,
                },
              },
            }),
            line_item: {
              purchase_orders_items: {
                purchasePrice: {
                  $ne: 0,
                },
              },
            },
          },
          populate: {
            line_item: {
              fields: ["id", "createdAt"],
              populate: {
                purchase_orders_items: {
                  populate: "*",
                },
                order: {
                  fields: ["id", "location_name"],
                },
              },
            },
          },
          sort: ["happenedAt:desc"],
        }
      );
      ctx.body = agreements;
    },
  })
);
