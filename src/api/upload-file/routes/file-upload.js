"use strict";

/**
 * file upload router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/upload-file",
      handler: "upload-file.uploadFile",
      config: {
        policies: [],
      },
    },
  ],
};
