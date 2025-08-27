const path = require("path");
module.exports = ({ env }) => {
  const client = env("DATABASE_CLIENT", "sqlite");
  const connections = {
    // mysql: {
    //   connection: {
    //     connectionString: env('DATABASE_URL'),
    //     host: env('DATABASE_HOST', 'localhost'),
    //     port: env.int('DATABASE_PORT', 3306),
    //     database: env('DATABASE_NAME', 'strapi'),
    //     user: env('DATABASE_USERNAME', 'strapi'),
    //     password: env('DATABASE_PASSWORD', 'strapi'),
    //     ssl: env.bool('DATABASE_SSL', false) && {
    //       key: env('DATABASE_SSL_KEY', undefined),
    //       cert: env('DATABASE_SSL_CERT', undefined),
    //       ca: env('DATABASE_SSL_CA', undefined),
    //       capath: env('DATABASE_SSL_CAPATH', undefined),
    //       cipher: env('DATABASE_SSL_CIPHER', undefined),
    //       rejectUnauthorized: env.bool(
    //         'DATABASE_SSL_REJECT_UNAUTHORIZED',
    //         true
    //       ),
    //     },
    //   },
    //   pool: { min: env.int('DATABASE_POOL_MIN', 2), max: env.int('DATABASE_POOL_MAX', 10) },
    // },
    // mysql2: {
    //   connection: {
    //     host: env('DATABASE_HOST', 'localhost'),
    //     port: env.int('DATABASE_PORT', 3306),
    //     database: env('DATABASE_NAME', 'strapi'),
    //     user: env('DATABASE_USERNAME', 'strapi'),
    //     password: env('DATABASE_PASSWORD', 'strapi'),
    //     ssl: env.bool('DATABASE_SSL', false) && {
    //       key: env('DATABASE_SSL_KEY', undefined),
    //       cert: env('DATABASE_SSL_CERT', undefined),
    //       ca: env('DATABASE_SSL_CA', undefined),
    //       capath: env('DATABASE_SSL_CAPATH', undefined),
    //       cipher: env('DATABASE_SSL_CIPHER', undefined),
    //       rejectUnauthorized: env.bool(
    //         'DATABASE_SSL_REJECT_UNAUTHORIZED',
    //         true
    //       ),
    //     },
    //   },
    //   pool: { min: env.int('DATABASE_POOL_MIN', 2), max: env.int('DATABASE_POOL_MAX', 10) },
    // },
    postgres: {
      connection: {
        connectionString:
          "postgres://uff8d1ha4hvt3p:pc6b173e95070d0413d57b251077c4834dd0bf36f314cc996117983ee055c8d58@c6m929eht211hc.cluster-czrs8kj4isg7.us-east-1.rds.amazonaws.com:5432/ddck7vlm1urmc5",
          // "postgres://avnadmin:AVNS_IhF5c72Gi_HYh8dQifI@pg-3208427f-tkturners-f6b2.k.aivencloud.com:24863/13June",
        // host: env('DATABASE_HOST', 'localhost'),
        // port: env.int('DATABASE_PORT', 5432),
        // database: env('DATABASE_NAME', 'strapi'),
        // user: env('DATABASE_USERNAME', 'strapi'),
        // password: env('DATABASE_PASSWORD', 'strapi'),
        ssl: env.bool("DATABASE_SSL", false) && {
          key: env("DATABASE_SSL_KEY", undefined),
          cert: env("DATABASE_SSL_CERT", undefined),
          ca: env("DATABASE_SSL_CA", undefined),
          capath: env("DATABASE_SSL_CAPATH", undefined),
          cipher: env("DATABASE_SSL_CIPHER", undefined),
          rejectUnauthorized: env.bool(
            "DATABASE_SSL_REJECT_UNAUTHORIZED",
            false
          ),
        },
        schema: env("DATABASE_SCHEMA", "public"),
      },
      pool: {
        min: env.int("DATABASE_POOL_MIN", 2),
        max: env.int("DATABASE_POOL_MAX", 10),
      },
    },
    // sqlite: {
    //   connection: {
    //     filename: path.join(
    //       __dirname,
    //       '..',
    //       env('DATABASE_FILENAME', '.tmp/data.db')
    //     ),
    //   },
    //   useNullAsDefault: true,
    // },
  };
  return {
    connection: {
      client,
      ...connections[client],
      acquireConnectionTimeout: env.int("DATABASE_CONNECTION_TIMEOUT", 60000),
    },
  };
};
