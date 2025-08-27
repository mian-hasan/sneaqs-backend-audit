const handleShiftCountingsAndLineItems = async (
  countings,
  lineItems,
  poItems,
  actualVariantId
) => {
  for (let i = 0; i < countings.length; i++) {
    const counting = countings[i];
    const countingUpdateRes = await strapi.entityService.update(
      "api::counting.counting",
      counting.id,
      {
        data: { variant: actualVariantId },
      }
    );
  }
  for (let c1 = 0; c1 < poItems.length; c1++) {
    const poItem = poItems[c1];
    const poItemUpdateRes = await strapi.entityService.update(
      "api::purchase-orders-item.purchase-orders-item",
      poItem.id,
      {
        data: {
          variant: actualVariantId,
        },
      }
    );
  }
};
module.exports = { handleShiftCountingsAndLineItems }