const { frontEndUrl } = require("../constants");

module.exports = (config, { strapi }) => {
  console.log("Custom middleware loaded: csp-header");
  return async (ctx, next) => {
    ctx.set(
      "Content-Security-Policy",
      `frame-ancestors 'self' ${frontEndUrl}`
    );
    await next();
  };
};