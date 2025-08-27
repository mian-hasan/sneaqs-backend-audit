// @ts-nocheck
const { pushStockDefaultData, shopLocationId } = require("../../../constants");
const {
  getAllOrdersWithNextPagePagination,
  updateShopifyProduct,
  pushStockOverShopify,
  getShopLocations,
  getProductVariantInventoryItem,
  getInventoryItems,
  getSingleProduct,
  getAllProducts,
  getShopifyProductVariant,
  productVariantUpdate,
  updateShopifyProductOption,
  createProductVariant,
  createProduct,
  createVariantOptions,
  inventoryActivation,
  getSingleProductVariant,
} = require("../../queries/allQueries");
const {
  fetchDataFromShopify,
  shopifyDataMutation,
} = require("../../queries/shopifyData");
const { Mutex } = require("async-mutex");

const mutex = new Mutex();

module.exports = {
  async getShopifyData(ctx) {
    try {
      const variables = {
        first: 30,
        after: null,
        last: null,
        before: null,
        query: "",
      };

      const data = await fetchDataFromShopify(
        getAllOrdersWithNextPagePagination,
        variables
      );

      ctx.body = data;
    } catch (error) {
      console.error("Error fetching orders:", error);
      ctx.body = "Error! Failed to fetch all orders from Shopify";
    }
  },

  async getShopifyShopLocations(ctx) {
    try {
      const data = await fetchDataFromShopify(getShopLocations, {});
      return data;
    } catch (error) {
      console.error("Error fetching shop location:", error);
      ctx.body = "Error! Failed to fetch shop locations from Shopify";
    }
  },

  async getProductVariantInventoryItem(ctx) {
    try {
      const data = await fetchDataFromShopify(getProductVariantInventoryItem, {
        id: ctx.query.variantId,
        locationId: ctx.query.locationId,
      });
      return data;
    } catch (error) {
      console.error("Error fetching shop location:", error);
      ctx.body = "Error! Failed to fetch shop locations from Shopify";
    }
  },

  async getInventoryItems(ctx) {
    try {
      const data = await fetchDataFromShopify(getInventoryItems, {
        first: 1,
        query: ctx.query.params,
        locationId: ctx.query.locationId,
      });
      return data;
    } catch (error) {
      console.error("Error fetching Inventory Item:", error);
      ctx.body = "Error! Failed to fetch inventory item from Shopify";
    }
  },

  async pushStockOverShopify(ctx) {
    return mutex.runExclusive(async () => {
      try {
        const variables = {
          input: {
            quantities: [
              {
                quantity: ctx.request.body.params.quantity,
                inventoryItemId: ctx.request.body.params.inventoryItemId,
                locationId: ctx.request.body.params.locationId,
              },
            ],
            ...pushStockDefaultData,
          },
        };
        const data = await shopifyDataMutation(pushStockOverShopify, variables);
        return data;
      } catch (error) {
        console.error("Error Pushing Stock:", error);
        ctx.body = "Error! Failed to push stock over Shopify";
      }
    });
  },

  async inventoryActivation(ctx) {
    return mutex.runExclusive(async () => {
      try {
        const variables = {
          inventoryItemId: ctx.request.body.inventoryItemId,
          inventoryItemUpdates: {
            locationId: ctx.request.body.locationId,
            activate: true,
          },
        };
        const data = await shopifyDataMutation(inventoryActivation, variables);
        return data;
      } catch (error) {
        console.error("Error inventory activation:", error);
        ctx.body = "Error! Failed to activate inventory";
      }
    });
  },

  async getShopifyProducts(ctx) {
    try {
      const data = await fetchDataFromShopify(getAllProducts, {
        first: ctx?.request?.body?.first,
        query: ctx?.request?.body?.query || "",
      });
      return data;
    } catch (error) {
      console.error("Error fetching Products:", error);
      ctx.body = "Error! Failed to fetch products from Shopify";
    }
  },

  async getShopifySingleProduct(ctx) {
    try {
      const data = await fetchDataFromShopify(
        getSingleProduct,
        ctx.request.body
      );
      return data;
    } catch (error) {
      console.error("Error fetching product:", error);
      ctx.body = "Error! Failed to fetch product from Shopify";
    }
  },

  async getShopifyProductVariants(ctx) {
    try {
      const data = await fetchDataFromShopify(
        getShopifyProductVariant,
        ctx.request.body
      );
      return data;
    } catch (error) {
      console.error("Error fetching product variants:", error);
      ctx.body = "Error! Failed to fetch product variants from Shopify";
    }
  },

  async getShopifySingleProductVariant(ctx) {
    try {
      const data = await fetchDataFromShopify(
        getSingleProductVariant,
        ctx.request.body
      );
      return data;
    } catch (error) {
      console.error("Error fetching product variant:", error);
      ctx.body = "Error! Failed to fetch product variant from Shopify";
    }
  },

  async updateProductOnShopify(ctx) {
    try {
      const variables = {
        input: ctx.request.body.productData.body,
        media: ctx.request.body.productData.media,
      };
      const data = await shopifyDataMutation(updateShopifyProduct, variables);
      return data;
    } catch (error) {
      console.error("Error Updating Product:", error);
      ctx.body = "Error! Failed to update product over Shopify";
    }
  },

  async updateShopifyProductVariant(ctx) {
    try {
      const variables = {
        productId: ctx.request.body.variantData.productId,
        variants: ctx.request.body.variantData.variants,
      };
      const data = await shopifyDataMutation(productVariantUpdate, variables);
      return data;
    } catch (error) {
      console.error("Error Updating Product Variant:", error);
      ctx.body = "Error! Failed to update product variant over Shopify";
    }
  },

  async updateShopifyProductOption(ctx) {
    try {
      const variables = {
        productId: ctx.request.body.productId,
        option: ctx.request.body.option,
        optionValuesToAdd: ctx.request.body.optionValues,
      };
      const data = await shopifyDataMutation(
        updateShopifyProductOption,
        variables
      );
      return data;
    } catch (error) {
      console.error("Error Updating Product Option:", error);
      ctx.body = "Error! Failed to update product option over Shopify";
    }
  },

  async createShopifyProductVariant(ctx) {
    try {
      const variables = {
        productId: ctx.request.body.variantData.productId,
        variants: ctx.request.body.variantData.variants,
      };
      const data = await shopifyDataMutation(createProductVariant, variables);
      return data;
    } catch (error) {
      console.error("Error Creating Product Variant:", error);
      ctx.body = "Error! Failed to create product variant over Shopify";
    }
  },

  async createShopifyProduct(ctx) {
    try {
      const variables = {
        input: ctx.request.body.productData.body,
        media: ctx.request.body.productData.media,
      };
      const data = await shopifyDataMutation(createProduct, variables);
      return data;
    } catch (error) {
      console.error("Error Creating Product:", error);
      ctx.body = "Error! Failed to create product over Shopify";
    }
  },

  async createShopifyProductVariantOptions(ctx) {
    try {
      const variables = {
        productId: ctx.request.body.optionsData.productId,
        options: ctx.request.body.optionsData.options,
      };
      const data = await shopifyDataMutation(createVariantOptions, variables);
      return data;
    } catch (error) {
      console.error("Error Creating Product Variant Option:", error);
      ctx.body = "Error! Failed to create product variant option over Shopify";
    }
  },

  async getProductData(ctx) {
    const { strapiProduct, shopifyProduct } = ctx.request.body;
    const variants = strapiProduct?.variants || shopifyProduct?.variants?.nodes;
    const product = {
      product: {
        body: {
          id: strapiProduct?.id || shopifyProduct?.id,
          title: strapiProduct?.title || shopifyProduct?.title,
          vendor: strapiProduct?.vendor || shopifyProduct?.vendor,
        },
        media: {
          originalSource:
            strapiProduct?.imageUrl ||
            shopifyProduct?.images?.edges?.[0]?.node?.url,
          mediaContentType: "IMAGE",
        },
      },
      variants: variants.map((el) => ({
        id: el?.id,
        inventoryItem: {
          tracked: true,
          sku: el?.sku,
        },
        price: el?.price,
        barcode: el?.barcode,
        size: el?.size,
      })),
    };

    return product;
  },

  async editShopifyProductVariants(ctx) {
    const { variants, productId, variantIds } = ctx.request.body;
    try {
      const { data } = await this.updateShopifyProductVariant({
        request: {
          body: {
            variantData: {
              productId: productId,
              variants: variants,
            },
          },
        },
      });

      for (
        let i = 0;
        i < data.productVariantsBulkUpdate.productVariants.length;
        i++
      ) {
        const variant = data.productVariantsBulkUpdate.productVariants[i];
        const strapiVariant = await strapi.entityService.findMany(
          "api::variant.variant",
          {
            filters: {
              sku: {
                $eq: variant.sku,
              },
              id: {
                $in: variantIds,
              },
            },
          }
        );

        if (strapiVariant.length === 0) continue;
        try {
          const strapiVariantUpdateRes =
            await await strapi.entityService.update(
              "api::variant.variant",
              strapiVariant[0].id,
              {
                data: {
                  shopify_variant_id: variant.id,
                },
              }
            );
        } catch (error) {
          console.log(error);
        }
      }

      return data;
    } catch (error) {
      console.log(error);
    }
  },

  async createShopifyProductVariants(ctx) {
    const { variants, productId, variantIds } = ctx.request.body;
    let newVariants = [];
    for (let i = 0; i < variants.length; i++) {
      const variant = variants[i];
      const { data: option } = await this.updateShopifyProductOption({
        request: {
          body: {
            productId: productId,
            optionValues: {
              name: variant.size,
            },
            option: {
              id: variant.optionId,
            },
          },
        },
      });

      const optionValueId =
        option.productOptionUpdate.product.options[0].optionValues.find(
          (el) => el.name === variant.size
        ).id;

      newVariants.push({
        barcode: variant.barcode,
        price: variant.price,
        inventoryItem: variant.inventoryItem,
        inventoryQuantities: [
          {
            availableQuantity: 0,
            locationId: shopLocationId,
          },
        ],
        optionValues: [
          {
            optionId: variant.optionId,
            id: optionValueId,
          },
        ],
      });
    }

    const { data: variantRes } = await this.createShopifyProductVariant({
      request: {
        body: {
          variantData: {
            productId: productId,
            variants: newVariants,
          },
        },
      },
    });

    for (
      let i = 0;
      i < variantRes.variant.productVariantsBulkCreate.productVariants.length;
      i++
    ) {
      const variant =
        variantRes.variant.productVariantsBulkCreate.productVariants[i];
      const strapiVariant = await strapi.entityService.findMany(
        "api::variant.variant",
        {
          filters: {
            sku: {
              $eq: variant.sku,
            },
            id: {
              $in: variantIds,
            },
          },
        }
      );
      if (strapiVariant.length === 0) continue;
      try {
        const strapiVariantUpdateRes = await strapi.entityService.update(
          "api::variant.variant",
          strapiVariant[0].id,
          {
            data: {
              shopify_variant_id: variant.id,
            },
          }
        );
      } catch (error) {
        console.log(error);
      }
    }
    return variantRes;
  },

  async editShopifyProduct(ctx) {
    const { product, variants, strapiProductId, variantIds } = ctx.request.body;

    try {
      const { data: updateShopifyProductRes } =
        await this.updateProductOnShopify({
          request: {
            body: { productData: product },
          },
        });

      try {
        const updateStrapiProductRes = await strapi.entityService.findMany(
          "api::product.product",
          strapiProductId,
          {
            data: {
              shopify_product_id:
                updateShopifyProductRes.productUpdate.product.id,
            },
          }
        );
      } catch (error) {
        console.log(error);
      }
      const optionId =
        updateShopifyProductRes.productUpdate.product.options[0].id;
      let createVariants = [];
      let updateVariants = [];
      for (let i = 0; i < variants.length; i++) {
        const variant = variants[i];
        if (variant.id) {
          updateVariants.push({
            id: variant.id,
            barcode: variant.barcode,
            inventoryItem: variant.inventoryItem,
            price: variant.price,
          });
        } else {
          const { data: shopifyProduct } = await this.getShopifyProductVariants(
            {
              request: {
                body: {
                  query: `sku:'${variant.inventoryItem.sku}'`,
                },
              },
            }
          );
          if (shopifyProduct.productVariants.nodes.length > 0) {
            updateVariants.push({
              id: shopifyProduct.productVariants.nodes[0].id,
              barcode: variant.barcode,
              inventoryItem: variant.inventoryItem,
              price: variant.price,
            });
          } else {
            createVariants.push({
              barcode: variant.barcode,
              inventoryItem: variant.inventoryItem,
              size: variant.size,
              price: variant.price,
              optionId: optionId,
            });
          }
        }
      }

      let variantsRes;
      if (updateVariants.length > 0) {
        variantsRes = await this.editShopifyProductVariants({
          request: {
            body: {
              variants: updateVariants,
              productId: product.body.id,
              variantIds: variantIds,
            },
          },
        });
      } else if (createVariants.length > 0) {
        variantsRes = await this.createShopifyProductVariants({
          request: {
            body: {
              variants: createVariants,
              productId: product.body.id,
              variantIds: variantIds,
            },
          },
        });
      }
      return {
        product: updateShopifyProductRes,
        variants: variantsRes,
      };
    } catch (error) {
      console.log(error);
    }
  },

  async createShopifyProductAndVariants(ctx) {
    const { productData, variants, strapiProductId, variantIds } =
      ctx.request.body;
    let shopifyProductRes;
    try {
      const { data } = await this.createShopifyProduct({
        request: {
          body: { productData: productData },
        },
      });
      shopifyProductRes = data;
    } catch (error) {
      console.log(error);
    }

    const updateStrapiProductRes = await strapi.entityService.update(
      "api::product.product",
      strapiProductId,
      {
        data: {
          shopify_product_id: shopifyProductRes.productCreate.product.id,
        },
      }
    );

    let shopifyVariantRes = [];
    if (variants.length > 0) {
      const { data } = await this.createShopifyProductVariantOptions({
        request: {
          body: {
            optionsData: {
              productId: shopifyProductRes.productCreate.product.id,
              options: [
                {
                  name: "Size",
                  position: 1,
                  values: variants.map((el) => ({
                    name: el.size,
                  })),
                },
              ],
            },
          },
        },
      });

      const variantNeedsToUpdateId =
        data.productOptionsCreate.product.variants.nodes[0]?.id;
      const options = data.productOptionsCreate.product.options.map((el) => ({
        optionId: el.id,
        optionValues: el.optionValues.map((el) => ({
          optionValueId: el.id,
          optionValueName: el.name,
        })),
      }));

      let newVariantsData = [];
      for (let i = 0; i < variants.length; i++) {
        const variant = variants[i];
        for (let c = 0; c < options.length; c++) {
          const option = options[c];
          for (let e = 0; e < option.optionValues.length; e++) {
            const optionValue = option.optionValues[e];
            if (optionValue.optionValueName === variant.size) {
              if (i !== 0) {
                newVariantsData.push({
                  ...variant,
                  optionId: option.optionId,
                  optionValueId: optionValue.optionValueId,
                });
              }
              continue;
            }
          }
        }
      }

      if (newVariantsData.length > 0) {
        try {
          const { data: variantRes } = await this.createShopifyProductVariant({
            request: {
              body: {
                variantData: {
                  productId: shopifyProductRes.productCreate.product.id,
                  variants: newVariantsData.map((el, i) => {
                    return {
                      inventoryItem: {
                        tracked: true,
                        sku: el.sku,
                      },
                      inventoryQuantities: [
                        {
                          availableQuantity: 0,
                          locationId: shopLocationId,
                        },
                      ],
                      price: el.price,
                      optionValues: [
                        {
                          optionId: el.optionId,
                          id: el.optionValueId,
                        },
                      ],
                      barcode: el.barcode ? String(el.barcode) : null,
                    };
                  }),
                },
              },
            },
          });

          for (
            let i = 0;
            i < variantRes.productVariantsBulkCreate.productVariants.length;
            i++
          ) {
            const variant =
              variantRes.productVariantsBulkCreate.productVariants[i];

            const strapiVariant = await strapi.entityService.findMany(
              "api::variant.variant",
              {
                filters: {
                  sku: {
                    $eq: variant.inventoryItem.sku,
                  },
                  id: {
                    $in: variantIds,
                  },
                },
              }
            );

            if (strapiVariant.length === 0) continue;
            try {
              const strapiVariantUpdateRes = await strapi.entityService.update(
                "api::variant.variant",
                strapiVariant[0].id,
                {
                  data: {
                    shopify_variant_id: variant.id,
                    shopify_product_id:
                      shopifyProductRes.productCreate.product.id,
                  },
                }
              );
            } catch (error) {
              console.log(error);
            }
          }
          shopifyVariantRes = variantRes;
          if (variantRes.productVariantsBulkCreate.userErrors.length > 0) {
            console.log(
              "Failed to create product variant",
              variantRes.productVariantsBulkCreate.userErrors
            );
          } else {
            console.log("Product Variant Created in shopify");
          }
        } catch (error) {
          console.log("Failed to create product variant", error);
        }
      }
      if (variantNeedsToUpdateId) {
        const { data } = await this.updateShopifyProductVariant({
          request: {
            body: {
              variantData: {
                productId: shopifyProductRes.productCreate.product.id,
                variants: [variants[0]].map((el, i) => {
                  return {
                    id: variantNeedsToUpdateId,
                    inventoryItem: {
                      tracked: true,
                      sku: el.sku,
                    },
                    price: el.price,
                    barcode: el.barcode ? String(el.barcode) : null,
                  };
                }),
              },
            },
          },
        });

        for (
          let i = 0;
          i < data.productVariantsBulkUpdate.productVariants.length;
          i++
        ) {
          const variant = data.productVariantsBulkUpdate.productVariants[i];

          const strapiVariant = await strapi.entityService.findMany(
            "api::variant.variant",
            {
              filters: {
                sku: {
                  $eq: variant.inventoryItem.sku,
                },
                id: {
                  $in: variantIds,
                },
              },
            }
          );

          if (strapiVariant.length === 0) continue;
          try {
            const strapiVariantUpdateRes = await strapi.entityService.update(
              "api::variant.variant",
              strapiVariant[0].id,
              {
                data: {
                  shopify_variant_id: variant.id,
                  shopify_product_id:
                    shopifyProductRes.productCreate.product.id,
                },
              }
            );
          } catch (error) {
            console.log(error);
          }
        }
      }
    }
    return { product: shopifyProductRes, variants: shopifyVariantRes };
  },

  async createAndUpdateProductInShopify(ctx) {
    const { product, variants, variantIds } = ctx.request.body;
    let shopifyProduct;
    let data;

    if (product.productId) {
      const { data: shopifyProductData } = await this.getShopifySingleProduct({
        request: {
          body: {
            id: `gid://shopify/Product/${product.productId.split("/")[4]}`,
          },
        },
      });
      data = shopifyProductData;
    } else {
      data = { product: null };
    }

    if (data.product) {
      shopifyProduct = await this.getProductData({
        request: {
          body: {
            strapiProduct: {
              ...product.body,
              imageUrl: product.media.originalSource,
              id: product.productId,
              variants: variants,
            },
            shopifyProduct: data.product,
          },
        },
      });
    } else {
      const { data: shopifyProductData } = await this.getShopifyProducts({
        request: {
          body: {
            first: 1,
            query: `sku:${product.sku}`,
          },
        },
      });

      if (shopifyProductData.products.edges.length > 0) {
        shopifyProduct = await this.getProductData({
          request: {
            body: {
              strapiProduct: {
                ...product.body,
                imageUrl: product.media.originalSource,
                id: product.productId,
                variants: variants,
              },
              shopifyProduct: shopifyProductData.products.edges[0].node,
            },
          },
        });
      }
    }

    if (shopifyProduct) {
      await this.editShopifyProduct({
        request: {
          body: {
            ...shopifyProduct,
            strapiProductId: product.strapiProductId,
            variantIds: variantIds,
          },
        },
      });
    } else {
      const shopifyProductRes = await this.createShopifyProductAndVariants({
        request: {
          body: {
            productData: {
              body: product.body,
              media: product.media,
            },
            variants: variants
              .filter((el) => el.size !== null)
              .map((el) => ({
                sku: el.sku,
                size: String(el.size),
                price: +el.price,
                barcode: el.barcode,
              })),
            strapiProductId: product.strapiProductId,
            variantIds: variantIds,
          },
        },
      });
    }

    ctx.body = shopifyProduct;
    return shopifyProduct;
  },

  async fetchProductFromStrapiAndCreateOrUpdateInShopify(ctx) {
    return mutex.runExclusive(async () => {
      const { productId } = ctx.query;

      const strapiProduct = await strapi.entityService.findOne(
        "api::product.product",
        productId,
        {
          populate: {
            variants: {
              fields: "*",
            },
          },
        }
      );

      const productData = {
        product: {
          body: {
            title: strapiProduct?.name,
            vendor: strapiProduct?.brand,
          },
          media: {
            originalSource:
              strapiProduct?.image_url ||
              "http://res.cloudinary.com/djxp0t8xl/image/upload/v1721404066/Sneaqs/zwdhkah7r8y3eynsmgpo.png",
            mediaContentType: "IMAGE",
          },
          sku:
            strapiProduct?.sku ||
            strapiProduct?.variants?.[0]?.sku?.split(":")?.[0],
          productId: strapiProduct?.shopify_product_id,
          strapiProductId: strapiProduct?.id,
        },
        variants: strapiProduct?.variants.map((el) => ({
          id: el?.shopify_variant_id,
          sku: el?.sku,
          barcode: el?.barcode,
          price: el?.price,
          size: el?.size,
          strapiVariantId: el?.id,
        })),
        variantIds: strapiProduct?.variants.map((el) => el?.id),
      };

      const createAndUpdateProductInShopifyRes =
        await this.createAndUpdateProductInShopify({
          request: { body: productData },
        });

      ctx.body = createAndUpdateProductInShopifyRes;
    });
  },
};
