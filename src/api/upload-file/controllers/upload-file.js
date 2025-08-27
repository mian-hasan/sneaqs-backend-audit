'use strict';

/**
 * upload-file controller
 */

const { createCoreController } = require('@strapi/strapi').factories;
const XLSX = require('xlsx');

module.exports = createCoreController('api::upload-file.upload-file', ({ strapi }) => ({
  async uploadFile(ctx) {
    //@ts-ignore
    const files = ctx.request.files
    
    if (!files || !files.file ) {
        return ctx.badRequest('No file uploaded');
      }

try{
      const file = files.file;

      const workbook = XLSX.readFile(file.path);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];

      const data = XLSX.utils.sheet_to_json(sheet);

      ctx.send(data);
    } catch (error) {
      console.error('Error processing file:', error);
      ctx.badRequest('Error processing file');
    }
  },
}));
