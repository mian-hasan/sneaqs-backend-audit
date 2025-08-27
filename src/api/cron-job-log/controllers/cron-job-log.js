"use strict";

/**
 * cron-job-log controller
 */

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController(
  "api::cron-job-log.cron-job-log",
  ({ strapi }) => ({
    async deleteAll(ctx) {
      const data = await strapi.entityService.findMany(
        "api::cron-job-log.cron-job-log",
        ctx.query
      );
      for (let i = 0; i < data.length; i++) {
        const el = data[i];
        const res = strapi
          .service("api::cron-job-log.cron-job-log")
          .delete(el.id);
      }
      ctx.body = data;
    },
  })
);
