"use strict";

const socketService = require("./services/socket");

module.exports = {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register(/*{ strapi }*/) {},

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  bootstrap({ strapi }) {
    console.log("🔥💸🌏:::::>>>>1");
    let { Server } = require("socket.io");
    
    console.log("🔥💸🌏:::::>>>>2");
    let io = new Server(strapi.server.httpServer, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"],
        allowedHeaders: ["my-custom-header"],
        credentials: true,
      },
    });
    console.log("🔥💸🌏:::::>>>>3");

    strapi.io = io;

    socketService.setupSocket(io, strapi);

    console.log("🔥💸🌏:::::>>>>4");
  },
};
