let ioInstance = null;

const socketService = {
  setIO(io) {
    ioInstance = io;
  },

  getIO() {
    if (!ioInstance) {
      throw new Error("Socket.io instance not initialized yet.");
    }
    return ioInstance;
  },

  setupSocket(io, strapi) {
    this.setIO(io);

    io.on("connection", (socket) => {
      console.log(`New socket connection: ${socket.id}`);

      socket.on("socketConnected", async (user) =>
        this.handleSocketConnection(socket, strapi, user)
      );

      socket.on("startEditing", async (poId) =>
        this.startEditing(socket, poId, strapi)
      );
      socket.on("takeOverEditing", async (poId) =>
        this.takeOverEditing(socket, io, poId, strapi)
      );
      socket.on("approveTakeOver", async (poId, requesterSocketId) =>
        this.approveTakeOver(socket, io, poId, requesterSocketId, strapi)
      );
      socket.on("denyTakeOver", async (requesterSocketId) =>
        this.denyTakeOver(io, requesterSocketId)
      );
      socket.on(
        "updatePOItems",
        async ({ poData, newData, poId, edit, user }) =>
          this.updatePOItems(
            socket,
            poData,
            newData,
            poId,
            edit,
            strapi,
            io,
            user
          )
      );

      socket.on("getNotifications", async ({ user }) =>
        this.getNotifications(socket, strapi, user)
      );

      socket.on("markAllNotificationsAsRead", async ({ notifications }) =>
        this.markAllNotificationsAsRead(socket, strapi, notifications)
      );

      socket.on("disconnect", async () =>
        this.handleDisconnect(socket, strapi)
      );

      socket.on("isNotEditing", async () =>
        this.handleIsNotEditing(socket, strapi)
      );
    });
  },

  async startEditing(socket, poId, strapi) {
    const poData = await strapi.entityService.findOne(
      "api::purchase-order.purchase-order",
      poId
    );

    const currentEditorSocketId = poData?.socketId;
    if (currentEditorSocketId) {
      socket.emit("cannotEdit", {
        message: "This PO is being edited by another user.",
      });
    } else {
      await strapi.entityService.update(
        "api::purchase-order.purchase-order",
        poId,
        {
          data: { socketId: socket.id, isEditing: true },
        }
      );
      socket.emit("editingGranted", {
        message: "You are now editing this PO.",
      });
    }
  },

  async handleSocketConnection(socket, strapi, user) {
    console.log("user", user);
    const userUpdateRes = await strapi.entityService.update(
      "plugin::users-permissions.user",
      user,
      {
        data: { socketId: socket.id },
      }
    );
  },

  async takeOverEditing(socket, io, poId, strapi) {
    const poData = await strapi.entityService.findOne(
      "api::purchase-order.purchase-order",
      poId
    );
    const currentEditorSocketId = poData?.socketId;

    const requesterSocketId = socket.id;

    if (currentEditorSocketId && currentEditorSocketId !== requesterSocketId) {
      io.to(currentEditorSocketId).emit("takeOverRequest", {
        message:
          "Another user wants to take over editing this PO. Do you approve?",
        poId,
        requesterSocketId: requesterSocketId,
      });

      const timeoutKey = `po-timeout-${poId}`;
      this.takeoverTimeouts = this.takeoverTimeouts || {};

      if (this.takeoverTimeouts[timeoutKey]) {
        clearTimeout(this.takeoverTimeouts[timeoutKey]);
      }

      this.takeoverTimeouts[timeoutKey] = setTimeout(async () => {
        const po = await strapi.entityService.findOne(
          "api::purchase-order.purchase-order",
          poId
        );

        if (po?.socketId === currentEditorSocketId) {
          await strapi.entityService.update(
            "api::purchase-order.purchase-order",
            poId,
            {
              data: { socketId: requesterSocketId, isEditing: true },
            }
          );

          io.to(requesterSocketId).emit("editingGranted", {
            message: "No response from current editor. You can now edit.",
          });
          io.to(currentEditorSocketId).emit("takeOverAutoRevoked", {
            message: "Your editing session has expired due to no response.",
          });
        }

        delete this.takeoverTimeouts[timeoutKey];
      }, 5000);
    } else {
      await strapi.entityService.update(
        "api::purchase-order.purchase-order",
        poId,
        {
          data: { socketId: socket.id, isEditing: true },
        }
      );
      socket.emit("editingGranted", {
        message: "You can start editing this PO.",
      });
    }
  },

  async approveTakeOver(socket, io, poId, requesterSocketId, strapi) {
    const timeoutKey = `po-timeout-${poId}`;
    if (this.takeoverTimeouts?.[timeoutKey]) {
      clearTimeout(this.takeoverTimeouts[timeoutKey]);
      delete this.takeoverTimeouts[timeoutKey];
    }

    await strapi.entityService.update(
      "api::purchase-order.purchase-order",
      poId,
      {
        data: { socketId: requesterSocketId, isEditing: true },
      }
    );

    io.to(requesterSocketId).emit("editingGranted", {
      message: "You have taken over the editing session.",
    });
    socket.emit("takeOverApproved", {
      message: "You have approved the takeover.",
    });
  },

  async denyTakeOver(io, requesterSocketId) {
    if (this.takeoverTimeouts) {
      for (const key in this.takeoverTimeouts) {
        clearTimeout(this.takeoverTimeouts[key]);
        delete this.takeoverTimeouts[key];
      }
    }
    io.to(requesterSocketId).emit("takeOverDenied", {
      message: "Your takeover request was denied.",
    });
  },

  async updatePOItems(socket, poData, newData, poId, edit, strapi, io, user) {
    try {
      const updatePORes = await strapi.entityService.update(
        "api::purchase-order.purchase-order",
        poId,
        {
          data: poData,
          populate: {
            supplier: {
              fields: "*",
            },
            warehouse_destination: {
              fields: "*",
            },
          },
        }
      );

      let updatePOItemsPORes;
      if (edit) {
        updatePOItemsPORes = await strapi
          .controller("api::purchase-orders-item.purchase-orders-item")
          .updatePoItemsWhileEditingPO({
            request: { body: { data: { newData } } },
          });
      } else {
        updatePOItemsPORes = await strapi
          .controller("api::purchase-orders-item.purchase-orders-item")
          .updatePOItemsWhileCreatingPO({
            request: { body: { data: { newData } } },
            query: { id: poId },
          });
      }

      const notificationRes = await strapi.entityService.create(
        "api::notification.notification",
        {
          data: {
            user: user,
            purchase_order: poId,
            reason: `Purchase Order ${poId} Saved`,
            publishedAt: new Date(),
          },
          populate: {
            purchase_order: {
              fields: "id",
            },
            user: {
              fields: ["id", "username"],
            },
          },
        }
      );
      io.emit("currentNotifications", notificationRes);

      socket.broadcast.emit("updatedPOItemsData", {
        newData: { ...updatePORes, purchase_orders_items: updatePOItemsPORes },
      });
    } catch (error) {
      console.log("Error while updating PO items:", error.message);
    }
  },

  async getNotifications(socket, strapi, user) {
    const notifications = await strapi.entityService.findMany(
      "api::notification.notification",
      {
        filters: {
          user: {
            id: {
              $eq: user,
            },
          },
        },
        populate: {
          purchase_order: {
            fields: "id",
          },
          user: {
            fields: ["id", "username"],
          },
          createdByUser: {
            fields: ["id", "username"],
          },
        },
      }
    );
    socket.emit("notifications", notifications);
  },

  async markAllNotificationsAsRead(socket, strapi, notifications) {
    for (let i = 0; i < notifications.length; i++) {
      const notification = notifications[i];
      const res = await strapi.entityService.update(
        "api::notification.notification",
        notification.id,
        {
          data: {
            read: true,
          },
        }
      );
    }
  },

  async handleDisconnect(socket, strapi) {
    const users = await strapi.entityService.findMany(
      "plugin::users-permissions.user",
      { filters: { socketId: { $eq: socket.id } } }
    );

    if (users?.[0]) {
      const userUpdateRes = await strapi.entityService.update(
        "plugin::users-permissions.user",
        users?.[0].id,
        {
          data: { socketId: null },
        }
      );
    }
    const poData = await strapi.entityService.findMany(
      "api::purchase-order.purchase-order",
      { filters: { socketId: { $eq: socket.id } } }
    );

    if (poData?.[0]) {
      console.log(`User disconnected: ${socket.id}`);
      await strapi.entityService.update(
        "api::purchase-order.purchase-order",
        poData[0].id,
        { data: { socketId: null, isEditing: false } }
      );
    }
  },

  async handleIsNotEditing(socket, strapi) {
    const poData = await strapi.entityService.findMany(
      "api::purchase-order.purchase-order",
      { filters: { socketId: { $eq: socket.id } } }
    );

    if (poData?.[0]) {
      console.log(`User disconnected: ${socket.id}`);
      await strapi.entityService.update(
        "api::purchase-order.purchase-order",
        poData[0].id,
        { data: { socketId: null, isEditing: false } }
      );
    }
  },
};

module.exports = socketService;
