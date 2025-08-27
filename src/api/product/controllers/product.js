// @ts-nocheck
"use strict";

const {
  deletedProductId,
  deletedProductName,
  customProductType,
} = require("../../../constants");
const { getPaginatedData } = require("../services/custom-product");

/**
 * product controller
 */

const { createCoreController } = require("@strapi/strapi").factories;
const { Mutex } = require("async-mutex");

const mutex = new Mutex();

module.exports = createCoreController("api::product.product", ({ strapi }) => ({
  async productWebhook(ctx) {
    return mutex.runExclusive(async () => {
      console.log("1");
      // @ts-ignore
      const data = ctx.request.body;
      const webhook = await strapi.entityService.findMany(
        "api::webhook-configuration.webhook-configuration",
        {
          filters: {
            webhook: {
              $eq: "Product Webhook",
            },
          },
        }
      );
      if (webhook[0].disabled) {
        ctx.throw(503, "Webhook is disabled now");
        return;
      }
      const product = {
        shopify_product_id: data?.admin_graphql_api_id,
        image_url: data?.image?.src,
        name: data?.title,
        productType: data?.productType,
        type: "Create Product Webhook",
        sku: data?.variants?.[0]?.sku?.split(":")?.[0],
        brand: data.vendor,
        publishedAt: new Date(),
      };

      const variants = data.variants.map((el) => ({
        shopify_variant_id: `gid://shopify/ProductVariant/${el.id}`,
        quantity: el?.inventory_quantity,
        price: el?.price,
        sku: el?.sku || "",
        size: el?.title,
        barcode: el?.barcode || null,
        type: "Create Product Webhook",
        publishedAt: new Date(),
      }));

      let strapiProduct = [];
      try {
        const productRes = await strapi.entityService.findMany(
          "api::product.product",
          {
            filters: {
              shopify_product_id: {
                $eq: product.shopify_product_id,
              },
            },
          }
        );
        if (productRes.length === 0) {
          const strapiProductRes = await strapi.entityService.findMany(
            "api::product.product",
            {
              filters: {
                sku: {
                  $eq: product.sku,
                },
              },
            }
          );

          if (strapiProductRes.length > 0) {
            if (
              !strapiProductRes?.[0]?.shopify_product_id ||
              product.shopify_product_id ===
                strapiProductRes?.[0]?.shopify_product_id
            ) {
              strapiProduct = strapiProductRes;
            }
          }
        } else {
          strapiProduct = productRes;
        }

        if (strapiProduct.length === 0) {
          try {
            const productRes = await strapi.entityService.create(
              "api::product.product",
              {
                data: product,
              }
            );
          } catch (error) {
            const res = await strapi.entityService.create(
              "api::webhook-log.webhook-log",
              {
                data: {
                  source: "create product webhook",
                  reason: JSON.stringify(error),
                  publishedAt: new Date(),
                },
              }
            );
            const webhookConfigUpdateRes = await strapi.entityService.findMany(
              "api::webhook-configuration.webhook-configuration",
              webhook[0].id,
              {
                data: {
                  disabled: false,
                },
              }
            );
          }
        } else if (strapiProduct.length > 0) {
          try {
            const productRes = await strapi.entityService.update(
              "api::product.product",
              strapiProduct[0].id,
              {
                data: {
                  ...product,
                  type: "Update Product Webhook",
                },
              }
            );
          } catch (error) {
            const res = await strapi.entityService.create(
              "api::webhook-log.webhook-log",
              {
                data: {
                  source: "create product webhook",
                  reason: JSON.stringify(error),
                  publishedAt: new Date(),
                },
              }
            );
            const webhookConfigUpdateRes = await strapi.entityService.findMany(
              "api::webhook-configuration.webhook-configuration",
              webhook[0].id,
              {
                data: {
                  disabled: false,
                },
              }
            );
          }
        }

        const strapiVariantProduct = await strapi.entityService.findMany(
          "api::product.product",
          {
            filters: {
              shopify_product_id: {
                $eq: product.shopify_product_id,
              },
            },
            populate: {
              variants: {
                fields: ["shopify_variant_id", "id", "sku"],
                populate: {
                  purchase_orders_items: {
                    fields: ["id"],
                  },
                },
              },
            },
          }
        );

        const variantsDeleteData = strapiVariantProduct[0].variants.filter(
          (el) => {
            return (
              el.shopify_variant_id &&
              !variants.some(
                (item) => el.shopify_variant_id === item.shopify_variant_id
              )
            );
          }
        );

        for (let i = 0; i < variantsDeleteData.length; i++) {
          const el = variantsDeleteData[i];
          if (el.purchase_orders_items.length === 0) {
            const deleteProductVariantRes = await strapi
              .service("api::variant.variant")
              .delete(el.id);
          } else {
            const strapiVariantRes = await strapi.entityService.update(
              "api::variant.variant",
              el.id,
              {
                data: {
                  product: deletedProductId,
                },
              }
            );
          }
        }

        for (let i = 0; i < variants.length; i++) {
          const variant = variants[i];
          let strapiVariant = [];
          const strapiVariantRes = await strapi.entityService.findMany(
            "api::variant.variant",
            {
              filters: {
                shopify_variant_id: {
                  $eq: variant.shopify_variant_id,
                },
              },
            }
          );

          if (strapiVariantRes.length === 0) {
            const variantRes = await strapi.entityService.findMany(
              "api::variant.variant",
              {
                filters: {
                  sku: {
                    $eq: variant.sku,
                  },
                },
              }
            );
            if (variantRes.length > 0) {
              if (
                !variant.shopify_variant_id ||
                variantRes?.[0]?.shopify_variant_id ===
                  variant.shopify_variant_id
              ) {
                strapiVariant = variantRes;
              }
            }
          } else {
            strapiVariant = strapiVariantRes;
          }

          if (strapiVariant.length === 0) {
            try {
              const variantRes = await strapi.entityService.create(
                "api::variant.variant",
                {
                  data: {
                    ...variant,
                    product: strapiVariantProduct[0]?.id,
                  },
                }
              );
            } catch (error) {
              const res = await strapi.entityService.create(
                "api::webhook-log.webhook-log",
                {
                  data: {
                    source: "create product webhook",
                    reason: JSON.stringify(error),
                    publishedAt: new Date(),
                  },
                }
              );
              const webhookConfigUpdateRes =
                await strapi.entityService.findMany(
                  "api::webhook-configuration.webhook-configuration",
                  webhook[0].id,
                  {
                    data: {
                      disabled: false,
                    },
                  }
                );
            }
          } else if (strapiVariant.length > 0) {
            try {
              const variantRes = await strapi.entityService.update(
                "api::variant.variant",
                strapiVariant[0]?.id,
                {
                  data: {
                    ...variant,
                    type: "Update Product Webhook",
                    product: strapiVariantProduct[0]?.id,
                  },
                }
              );
            } catch (error) {
              const res = await strapi.entityService.create(
                "api::webhook-log.webhook-log",
                {
                  data: {
                    source: "create product webhook",
                    reason: JSON.stringify(error),
                    publishedAt: new Date(),
                  },
                }
              );
              const webhookConfigUpdateRes =
                await strapi.entityService.findMany(
                  "api::webhook-configuration.webhook-configuration",
                  webhook[0].id,
                  {
                    data: {
                      disabled: false,
                    },
                  }
                );
            }
          }
        }
        ctx.body = product;
      } catch (error) {
        console.log("🔥💸🌏:::::>>>>", error);
        const res = await strapi.entityService.create(
          "api::webhook-log.webhook-log",
          {
            data: {
              source: "create product webhook",
              reason: JSON.stringify(error),
              publishedAt: new Date(),
            },
          }
        );
      }
    });
  },

  async deleteProductWebhook(ctx) {
    return mutex.runExclusive(async () => {
      // @ts-ignore
      const data = ctx.request.body;
      const product = await strapi.entityService.findMany(
        "api::product.product",
        {
          filters: {
            shopify_product_id: {
              $eq: `gid://shopify/Product/${data.id}`,
            },
          },
          populate: {
            variants: {
              fields: ["id"],
            },
          },
        }
      );

      if (product.length > 0) {
        const deleteProductRes = await strapi
          .service("api::product.product")
          .delete(product[0]?.id);

        for (let i = 0; i < product[0].variants.length; i++) {
          const el = product[0].variants[i];
          const deleteProductVariantRes = await strapi
            .service("api::variant.variant")
            .delete(el.id);
        }
      }
      ctx.body = data;
    });
  },

  async getAllPaginatedProducts(ctx) {
    const {
      page,
      pageSize,
      searchQuery,
      priceRangeStart,
      priceRangeEnd,
      stockRangeStart,
      stockRangeEnd,
      isChecked,
      sortingDirection,
    } = ctx.query;

    const commonFilters = {
      variantsWithPrice: {
        price: {
          $gte: parseInt(priceRangeStart),
          $lte: parseInt(priceRangeEnd),
        },
      },
      variantsWithoutPrice: {
        $or: [
          {
            price: {
              $null: true,
            },
          },
          {
            price: {
              $eq: 0,
            },
          },
        ],
      },
    };

    const allProducts = await strapi.entityService.findMany(
      "api::product.product",
      {
        filters: {
          ...(searchQuery && {
            $and: [
              {
                $or: [
                  { name: { $containsi: searchQuery } },
                  { brand: { $containsi: searchQuery } },
                  { model: { $containsi: searchQuery } },
                  {
                    variants: {
                      $or: [
                        { sku: { $containsi: searchQuery } },
                        { size: { $containsi: searchQuery } },
                        {
                          barcode: { $containsi: searchQuery },
                        },
                      ],
                    },
                  },
                ],
              },
              {
                type: {
                  $ne: customProductType,
                },
                name: {
                  $ne: deletedProductName,
                },
              },
            ],
            ...(parseInt(priceRangeStart) || parseInt(priceRangeEnd)
              ? {
                  $or: [
                    { variants: commonFilters.variantsWithPrice },
                    ...(isChecked
                      ? [{ variants: commonFilters.variantsWithoutPrice }]
                      : []),
                  ],
                }
              : {}),
          }),
        },
        ...(!searchQuery && {
          filters: {
            type: {
              $ne: customProductType,
            },
            name: {
              $ne: deletedProductName,
            },
            ...(parseInt(priceRangeStart) || parseInt(priceRangeEnd)
              ? {
                  $or: [
                    { variants: commonFilters.variantsWithPrice },
                    ...(Boolean(isChecked)
                      ? [{ variants: commonFilters.variantsWithoutPrice }]
                      : []),
                  ],
                }
              : {}),
          },
        }),
        populate: {
          variants: {
            populate: {
              purchase_orders_items: {
                populate: "*",
              },
            },
          },
        },
      }
    );

    if (allProducts) {
      let productsWithStockFilter = {
        data: { paginatedProducts: [] },
        meta: {
          pagination: {
            page: 0,
            pageSize: 0,
            pageCount: 0,
            total: 0,
          },
        },
      };
      if (
        (parseInt(stockRangeStart) === 0 || parseInt(stockRangeStart)) &&
        (parseInt(stockRangeEnd) === 0 || parseInt(stockRangeEnd))
      ) {
        let allProductsWithStockFilter = [];
        for (let j = 0; j < allProducts.length; j++) {
          const product = allProducts[j];
          const productsWithoutOrders = product?.variants?.map((variant) =>
            variant?.purchase_orders_items?.filter(
              (po) =>
                po?.purchase_order &&
                !po.order &&
                !po.line_item &&
                po?.purchase_order?.status === "received"
            )
          );

          const stock = productsWithoutOrders
            .map((el) => el.length)
            .reduce((acc, curr) => acc + curr, 0);

          if (
            stock >= parseInt(stockRangeStart) &&
            stock <= parseInt(stockRangeEnd)
          ) {
            allProductsWithStockFilter.push({ ...product, stock });
          }
        }

        let newProductsData = [];
        if (sortingDirection === "asc") {
          newProductsData = allProductsWithStockFilter.sort(
            (a, b) => a.stock - b.stock
          );
        } else if (sortingDirection === "desc") {
          newProductsData = allProductsWithStockFilter.sort(
            (a, b) => b.stock - a.stock
          );
        }
        if (allProductsWithStockFilter.length > pageSize) {
          const paginatedProducts = getPaginatedData({
            dataTobePaginated: allProductsWithStockFilter,
            page,
            pageSize,
          });
          productsWithStockFilter.data.paginatedProducts =
            paginatedProducts.paginatedProducts;
          const total = paginatedProducts.total;

          productsWithStockFilter.meta.pagination = {
            page: parseInt(page),
            pageSize: parseInt(pageSize),
            pageCount: Math.ceil(total / parseInt(pageSize)),
            total,
          };
        } else {
          productsWithStockFilter.data.paginatedProducts =
            allProductsWithStockFilter;
          const total = allProductsWithStockFilter.length;
          productsWithStockFilter.meta.pagination = {
            page: parseInt(page),
            pageSize: total,
            pageCount: Math.ceil(total / parseInt(pageSize)),
            total,
          };
        }
      }

      ctx.body = productsWithStockFilter;
    }
  },

  async getAllProductTypes(ctx) {
    const productTypes = await strapi.entityService.findMany(
      "api::product.product",
      {
        filters: {
          productType: {
            $notNull: true,
          },
        },
        fields: ["productType"],
      }
    );

    const productTypeUnique = [
      ...new Set(productTypes.map((el) => el.productType)),
    ].filter((item) => item.trim() !== "");

    ctx.body = productTypeUnique;
  },

  async getWarehouseBasedStockProducts(ctx) {
    const { warehouseId, searchValue, page, pageSize } = ctx.query;
    const variants = await strapi.entityService.findMany(
      "api::variant.variant",
      {
        filters: {
          purchase_orders_items: {
            warehouse_destination: {
              id: {
                $eq: warehouseId,
              },
            },
            purchase_order: {
              status: {
                $eq: "received",
              },
            },
            order: {
              id: {
                $null: true,
              },
            },
            line_item: {
              id: {
                $null: true,
              },
            },
          },
          product: {
            name: {
              $ne: deletedProductName,
            },
          },
          ...(searchValue && {
            $or: [
              {
                sku: {
                  $containsi: searchValue,
                },
              },
              {
                product: {
                  name: {
                    $containsi: searchValue,
                  },
                },
              },
            ],
          }),
        },
        populate: {
          product: {
            fields: [
              "id",
              "name",
              "image_url",
              "sku",
              "brand",
              "shopify_product_id",
            ],
          },
          purchase_orders_items: {
            fields: ["id"],
            populate: {
              warehouse_destination: {
                fields: ["id", "name"],
              },
              purchase_order: {
                fields: ["id", "status"],
              },
              order: {
                fields: ["id"],
              },
              line_item: {
                fields: ["id"],
              },
            },
          },
        },
      }
    );

    const filteredVariants = variants
      .map((el) => ({
        ...el,
        purchase_orders_items: el.purchase_orders_items.filter(
          (poi) =>
            poi.purchase_order &&
            !poi.order &&
            !poi.line_item &&
            poi.purchase_order.status === "received" &&
            poi.warehouse_destination &&
            poi.warehouse_destination.id == warehouseId
        ),
      }))
      .filter((el) => el.purchase_orders_items.length);

    const products = [];

    filteredVariants.forEach((variant) => {
      const productId = variant?.product ? variant.product.id : "undefined";

      let product = products.find((p) => p?.id === productId);

      if (!product) {
        product = {
          id: productId,
          name: variant?.product?.name,
          image_url: variant?.product?.image_url,
          brand: variant?.product?.brand,
          sku: variant?.product?.sku,
          shopify_product_id: variant?.product?.shopify_product_id,
          variants: [],
        };
        products.push(product);
      }

      product.variants.push({
        id: variant.id,
        sku: variant.sku,
        price: variant.price,
        barcode: variant.barcode,
        size: variant.size,
        createdAt: variant.createdAt,
        updatedAt: variant.updatedAt,
        publishedAt: variant.publishedAt,
        shopify_variant_id: variant.shopify_variant_id,
        inventoryItemId: variant.inventoryItemId,
        shopify_product_id: variant.shopify_product_id,
        name: variant.name,
        image_url: variant.image_url,
        purchase_orders_items: variant.purchase_orders_items,
      });
    });

    if (products.length) {
      let paginatedWarehouseBasedStockProduct = {
        data: { paginatedWarehouseBasedStockProducts: [] },
        meta: {
          pagination: {
            page: 0,
            pageSize: 0,
            pageCount: 0,
            total: 0,
          },
        },
      };

      if (products.length > pageSize) {
        const paginatedProducts = getPaginatedData({
          dataTobePaginated: products,
          page: page,
          pageSize,
        });
        paginatedWarehouseBasedStockProduct.data.paginatedWarehouseBasedStockProducts =
          paginatedProducts.paginatedProducts;
        const total = paginatedProducts.total;

        paginatedWarehouseBasedStockProduct.meta.pagination = {
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          pageCount: Math.ceil(total / parseInt(pageSize)),
          total,
        };
      } else {
        paginatedWarehouseBasedStockProduct.data.paginatedWarehouseBasedStockProducts =
          products;
        const total = products.length;
        paginatedWarehouseBasedStockProduct.meta.pagination = {
          page: parseInt(page),
          pageSize: total,
          pageCount: Math.ceil(total / parseInt(pageSize)),
          total,
        };
      }

      ctx.body = paginatedWarehouseBasedStockProduct;
    }
  },

  async getAllProductVendors(ctx) {
    const productBrands = await strapi.entityService.findMany(
      "api::product.product",
      {
        filters: {
          brand: {
            $notNull: true,
          },
        },
        fields: ["brand"],
      }
    );

    const productBrandUnique = [
      ...new Set(productBrands.map((el) => el.brand)),
    ].filter((item) => item.trim() !== "");

    ctx.body = productBrandUnique;
  },
}));
