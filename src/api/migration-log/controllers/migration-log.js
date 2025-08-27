'use strict';

/**
 * migration-log controller
 */

const { createCoreController } = require('@strapi/strapi').factories;

module.exports = createCoreController('api::migration-log.migration-log', ({ strapi }) => ({
    async deleteAll(ctx) {
      const data = await strapi.entityService.findMany(
        "api::migration-log.migration-log"
      );
      for (let i = 0; i < data.length; i++) {
        const el = data[i];
        const res = strapi
          .service("api::migration-log.migration-log")
          .delete(el.id);
      }
      ctx.body = data;
    },
  }));
