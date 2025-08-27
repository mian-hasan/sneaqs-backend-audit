// @ts-nocheck
"use strict";

/**
 * un-synced-stock controller
 */

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController(
  "api::un-synced-stock.un-synced-stock",
  ({ strapi }) => ({
    async deleteAllUnSyncedStock(ctx) {
      const unSyncedStock = await strapi.entityService.findMany(
        "api::un-synced-stock.un-synced-stock"
      );

      for (let i = 0; i < unSyncedStock.length; i++) {
        const stock = unSyncedStock[i];
        const deleteres = await strapi.entityService.delete(
          "api::un-synced-stock.un-synced-stock",
          stock.id
        );
      }

      ctx.body = unSyncedStock;
      return unSyncedStock;
    },

    async findUnSyncedStock(ctx) {
      const { configId } = ctx.query;
      const variants = await strapi.entityService.findMany(
        "api::variant.variant",
        {
          filters: {
            purchase_orders_items: {
              id: {
                $notNull: true,
              },
            },
            type: {
              $ne: "Custom Product",
            },
            shopify_variant_id: {
              $notNull: true,
            },
          },
        }
      );

      const warehouses = await strapi.entityService.findMany(
        "api::warehouse-destination.warehouse-destination",
        {
          filters: {
            $or: [
              {
                name: {
                  $eq: "Hoofddorp",
                },
              },
              {
                name: {
                  $eq: "Haarlem",
                },
              },
            ],
          },
        }
      );

      let unSyncedVariants = [];
      for (let i = 0; i < variants.length; i++) {
        const variant = variants[i];
        console.log(i);
        const { data } = await strapi
          .controller("api::shopify-config.shopify-config")
          .getShopifySingleProductVariant({
            request: {
              body: {
                id: variant.shopify_variant_id,
              },
            },
          });

        if (!data?.productVariant?.inventoryItem) continue;

        const inventoryItemId = data?.productVariant?.inventoryItem?.id;

        const availableAtShopify =
          data?.productVariant?.inventoryItem?.inventoryLevels?.nodes?.map(
            (el) => ({
              location: el.location.name,
              quantity: el.quantities[0].quantity,
            })
          );

        for (let c1 = 0; c1 < warehouses.length; c1++) {
          const warehouse = warehouses[c1];
          const stock = await strapi.entityService.count(
            "api::purchase-orders-item.purchase-orders-item",
            {
              filters: {
                purchase_order: {
                  status: {
                    $eq: "received",
                  },
                },
                order: {
                  id: { $null: true },
                },
                line_item: {
                  id: { $null: true },
                },
                warehouse_destination: {
                  id: {
                    $eq: warehouse.id,
                  },
                },
                sku: {
                  $eq: variant.sku,
                },
              },
            }
          );

          const stockAtShopify =
            availableAtShopify.find((el) => el.location === warehouse.name)
              ?.quantity || 0;

          if (stockAtShopify !== stock) {
            console.log("Un Synced stock found", {
              ...variant,
              inventoryItemId,
              warehouse: warehouse.name,
              stockAtAse: stock,
              stockAtShopify,
            });
            unSyncedVariants.push({
              ...variant,
              inventoryItemId,
              warehouse: warehouse.name,
              stockAtAse: stock,
              stockAtShopify,
            });

            const unSyncedStockRes = await strapi.entityService.create(
              "api::un-synced-stock.un-synced-stock",
              {
                data: {
                  inventoryItemId: inventoryItemId,
                  location: warehouse.name,
                  stockAtAse: String(stock),
                  stockAtShopify: String(stockAtShopify),
                  variant: variant.id,
                  publishedAt: new Date(),
                },
              }
            );
          }
        }
      }

      await strapi.entityService.update(
        "api::un-synced-stock-configuration.un-synced-stock-configuration",
        configId,
        {
          data: {
            checkingStockSync: false,
            completedAt: new Date(),
          },
        }
      );

      ctx.body = unSyncedVariants;
      return unSyncedVariants;
    },

    async unSyncedStock(ctx) {
      const configRes = await strapi.entityService.findMany(
        "api::un-synced-stock-configuration.un-synced-stock-configuration"
      );

      if (!configRes.checkingStockSync) {
        const configUpdateres = await strapi.entityService.update(
          "api::un-synced-stock-configuration.un-synced-stock-configuration",
          configRes.id,
          {
            data: {
              checkingStockSync: true,
              startedAt: new Date(),
            },
          }
        );

        await this.deleteAllUnSyncedStock(ctx);

        const res = this.findUnSyncedStock({
          ...ctx,
          query: {
            configId: configRes.id,
          },
        });

        ctx.body = configUpdateres;
      }
    },

    async fixUnSyncedStock(ctx) {
      const unSyncedStock = await strapi.entityService.findMany(
        "api::un-synced-stock.un-synced-stock",
        {
          populate: {
            variant: {
              fields: ["id", "sku"],
              populate: {
                product: {
                  fields: ["id", "name"],
                },
              },
            },
          },
        }
      );

      for (let i = 0; i < unSyncedStock.length; i++) {
        const stock = unSyncedStock[i];
        const warehouse = await strapi.entityService.findMany(
          "api::warehouse-destination.warehouse-destination",
          {
            filters: {
              name: {
                $eq: stock.location,
              },
            },
          }
        );
        const stockTobeAdjusted = {
          sku: stock.variant?.sku,
          aseStock: stock.stockAtAse,
          availableAtShopify: stock.stockAtShopify,
          inventoryItemId: stock.inventoryItemId,
        };
        const stockAdjustmentRes = await strapi.entityService.create(
          "api::stock-adjustment.stock-adjustment",
          {
            data: {
              adjustmentStatus: "in-progress",
              name: stock.variant.product?.name,
              productId: `${stock.variant.product.id}`,
              publishedAt: new Date(),
              sku: stock.variant?.sku,
              variantId: `${stock.variant.id}`,
              response: JSON.stringify(stockTobeAdjusted),
              source: "Un Synced Stock",
            },
          }
        );
        try {
          const { data: pushStockRes } = await strapi
            .controller("api::shopify-config.shopify-config")
            .pushStockOverShopify({
              request: {
                body: {
                  params: {
                    quantity: +stock.stockAtAse,
                    inventoryItemId: stock.inventoryItemId,
                    locationId: warehouse[0].shopify_warehouse_id,
                  },
                },
              },
            });
          await strapi.entityService.update(
            "api::stock-adjustment.stock-adjustment",
            stockAdjustmentRes.id,
            {
              data: {
                adjustmentStatus: "adjusted",
                response: JSON.stringify({
                  ...pushStockRes,
                  ...stockTobeAdjusted,
                }),
              },
            }
          );
        } catch (error) {
          console.log("unsyncing fixing error", error);
          await strapi.entityService.update(
            "api::stock-adjustment.stock-adjustment",
            stockAdjustmentRes.id,
            {
              data: {
                adjustmentStatus: "error",
                response: JSON.stringify(error),
              },
            }
          );
        }
      }

      ctx.body = unSyncedStock;
    },
  })
);
