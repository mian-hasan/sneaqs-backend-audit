"use strict";

/**
 * notifications router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/createOrderNotifications",
      handler: "notification.createOrderNotifications",
      config: {
        policies: [],
      },
    },
  ],
};
