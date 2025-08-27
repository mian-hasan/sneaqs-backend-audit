module.exports = {
  async afterCreate(event) {
    const { params, result } = event;
    const { id, status } = result;

    if (status === "created") {
      await strapi.entityService.update(
        "api::purchase-order.purchase-order",
        id,
        {
          data: {
            createdStatusSetAt: String(new Date()),
          },
        }
      );
    } else if (status === "received") {
      await strapi.entityService.update(
        "api::purchase-order.purchase-order",
        id,
        {
          data: {
            receivedAt: String(new Date()),
          },
        }
      );
    }
  },
  async afterUpdate(event) {
    const { params, result } = event;
    const { id } = result;

    const currentPO = await strapi.entityService.findOne(
      "api::purchase-order.purchase-order",
      id
    );

    if (currentPO.status === "created" && !currentPO.createdStatusSetAt) {
      await strapi.entityService.update(
        "api::purchase-order.purchase-order",
        id,
        {
          data: {
            createdStatusSetAt: String(new Date()),
          },
        }
      );
    } else if (currentPO.status === "received" && !currentPO.receivedAt) {
      await strapi.entityService.update(
        "api::purchase-order.purchase-order",
        id,
        {
          data: {
            receivedAt: String(new Date()),
          },
        }
      );
    }
  },
};
