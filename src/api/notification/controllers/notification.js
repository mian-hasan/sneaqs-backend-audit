"use strict";
/**
 * notification controller
 */

const { createCoreController } = require("@strapi/strapi").factories;
const socketService = require("../../../services/socket");

module.exports = createCoreController(
  "api::notification.notification",
  ({ strapi }) => ({
    async createOrderNotifications(ctx) {
      const io = socketService.getIO();

      console.log("✅ IO Instance Available:", !!io);
      // @ts-ignore
      const data = ctx.request.body.data;

      const key = `${data.id}-${data.type}`;

      const users = await strapi.entityService.findMany(
        "plugin::users-permissions.user",
        {
          populate: {
            role: {
              fields: "*",
            },
          },
        }
      );

      const notificationsFound = await strapi.entityService.findMany(
        "api::notification.notification",
        {
          filters: {
            key: key,
          },
        }
      );

      const userFound = users.find((el) => el.username === data.location);

      if (notificationsFound.length === 0) {
        const notificationRes = await strapi.entityService.create(
          "api::notification.notification",
          {
            data: {
              // key: key,
              type: data.type,
              reason: data.reason,
              purchase_order: data.purchase_order,
              user: userFound.id,
              publishedAt: new Date(),
            },
            populate: {
              user: {
                fields: ["id", "username"],
              },
            },
          }
        );

        for (let i = 0; i < users.length; i++) {
          const user = users[i];
          if (
            (user.username === data.location || user.role.name === "Admin") &&
            user.socketId
          ) {
            console.log(
              "🎯 Emitting notification to:",
              user.username,
              user.socketId
            );
            console.log("📨 Emitting data:", notificationRes);
            io.emit("currentNotifications", notificationRes);
          }
        }
      }
    },
  })
);
