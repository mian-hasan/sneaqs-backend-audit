module.exports = (config, { strapi }) => {
  console.log('Custom middleware loaded: ngrok-header');
  return async (ctx, next) => {
    await next();
    ctx.set('ngrok-skip-browser-warning', 'true');
  };
};
