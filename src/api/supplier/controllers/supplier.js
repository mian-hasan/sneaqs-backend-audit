"use strict";

/**
 * supplier controller
 */

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController(
  "api::supplier.supplier",
  ({ strapi }) => ({
    async deleteSupplier(ctx) {
      const { id } = ctx.query;
      const purchaseOrders = await strapi.entityService.findMany(
        "api::purchase-order.purchase-order",
        {
          populate: {
            supplier: {
              populate: "*",
            },
          },
          filters: {
            supplier: {
              id: {
                $eq: id,
              },
            },
          },
        }
      );
      if(purchaseOrders.length){
        ctx.throw(400, 'Supplier cannot be deleted due to a relation with purchase order');
        return
      }else{
        await strapi.entityService.delete("api::supplier.supplier", id)
        ctx.body = 'Supplier was deleted successfully'
      }
    },
  })
);
