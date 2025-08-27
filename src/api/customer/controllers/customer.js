'use strict';

/**
 * customer controller
 */

const { createCoreController } = require('@strapi/strapi').factories;

module.exports = createCoreController('api::customer.customer', ({ strapi }) => ({
    async deleteAll(ctx) {
      const data = await strapi.entityService.findMany(
        "api::customer.customer"
      );
      for (let i = 0; i < data.length; i++) {
        const el = data[i];
        const res = strapi
          .service("api::customer.customer")
          .delete(el.id);
      }
      ctx.body = data;
    },
  }));
