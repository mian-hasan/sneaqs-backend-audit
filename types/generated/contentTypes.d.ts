import type { Schema, Attribute } from '@strapi/strapi';

export interface AdminPermission extends Schema.CollectionType {
  collectionName: 'admin_permissions';
  info: {
    name: 'Permission';
    description: '';
    singularName: 'permission';
    pluralName: 'permissions';
    displayName: 'Permission';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    action: Attribute.String &
      Attribute.Required &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    actionParameters: Attribute.JSON & Attribute.DefaultTo<{}>;
    subject: Attribute.String &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    properties: Attribute.JSON & Attribute.DefaultTo<{}>;
    conditions: Attribute.JSON & Attribute.DefaultTo<[]>;
    role: Attribute.Relation<'admin::permission', 'manyToOne', 'admin::role'>;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'admin::permission',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'admin::permission',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface AdminUser extends Schema.CollectionType {
  collectionName: 'admin_users';
  info: {
    name: 'User';
    description: '';
    singularName: 'user';
    pluralName: 'users';
    displayName: 'User';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    firstname: Attribute.String &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    lastname: Attribute.String &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    username: Attribute.String;
    email: Attribute.Email &
      Attribute.Required &
      Attribute.Private &
      Attribute.Unique &
      Attribute.SetMinMaxLength<{
        minLength: 6;
      }>;
    password: Attribute.Password &
      Attribute.Private &
      Attribute.SetMinMaxLength<{
        minLength: 6;
      }>;
    resetPasswordToken: Attribute.String & Attribute.Private;
    registrationToken: Attribute.String & Attribute.Private;
    isActive: Attribute.Boolean &
      Attribute.Private &
      Attribute.DefaultTo<false>;
    roles: Attribute.Relation<'admin::user', 'manyToMany', 'admin::role'> &
      Attribute.Private;
    blocked: Attribute.Boolean & Attribute.Private & Attribute.DefaultTo<false>;
    preferedLanguage: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<'admin::user', 'oneToOne', 'admin::user'> &
      Attribute.Private;
    updatedBy: Attribute.Relation<'admin::user', 'oneToOne', 'admin::user'> &
      Attribute.Private;
  };
}

export interface AdminRole extends Schema.CollectionType {
  collectionName: 'admin_roles';
  info: {
    name: 'Role';
    description: '';
    singularName: 'role';
    pluralName: 'roles';
    displayName: 'Role';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    name: Attribute.String &
      Attribute.Required &
      Attribute.Unique &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    code: Attribute.String &
      Attribute.Required &
      Attribute.Unique &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    description: Attribute.String;
    users: Attribute.Relation<'admin::role', 'manyToMany', 'admin::user'>;
    permissions: Attribute.Relation<
      'admin::role',
      'oneToMany',
      'admin::permission'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<'admin::role', 'oneToOne', 'admin::user'> &
      Attribute.Private;
    updatedBy: Attribute.Relation<'admin::role', 'oneToOne', 'admin::user'> &
      Attribute.Private;
  };
}

export interface AdminApiToken extends Schema.CollectionType {
  collectionName: 'strapi_api_tokens';
  info: {
    name: 'Api Token';
    singularName: 'api-token';
    pluralName: 'api-tokens';
    displayName: 'Api Token';
    description: '';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    name: Attribute.String &
      Attribute.Required &
      Attribute.Unique &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    description: Attribute.String &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }> &
      Attribute.DefaultTo<''>;
    type: Attribute.Enumeration<['read-only', 'full-access', 'custom']> &
      Attribute.Required &
      Attribute.DefaultTo<'read-only'>;
    accessKey: Attribute.String &
      Attribute.Required &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    lastUsedAt: Attribute.DateTime;
    permissions: Attribute.Relation<
      'admin::api-token',
      'oneToMany',
      'admin::api-token-permission'
    >;
    expiresAt: Attribute.DateTime;
    lifespan: Attribute.BigInteger;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'admin::api-token',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'admin::api-token',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface AdminApiTokenPermission extends Schema.CollectionType {
  collectionName: 'strapi_api_token_permissions';
  info: {
    name: 'API Token Permission';
    description: '';
    singularName: 'api-token-permission';
    pluralName: 'api-token-permissions';
    displayName: 'API Token Permission';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    action: Attribute.String &
      Attribute.Required &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    token: Attribute.Relation<
      'admin::api-token-permission',
      'manyToOne',
      'admin::api-token'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'admin::api-token-permission',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'admin::api-token-permission',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface AdminTransferToken extends Schema.CollectionType {
  collectionName: 'strapi_transfer_tokens';
  info: {
    name: 'Transfer Token';
    singularName: 'transfer-token';
    pluralName: 'transfer-tokens';
    displayName: 'Transfer Token';
    description: '';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    name: Attribute.String &
      Attribute.Required &
      Attribute.Unique &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    description: Attribute.String &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }> &
      Attribute.DefaultTo<''>;
    accessKey: Attribute.String &
      Attribute.Required &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    lastUsedAt: Attribute.DateTime;
    permissions: Attribute.Relation<
      'admin::transfer-token',
      'oneToMany',
      'admin::transfer-token-permission'
    >;
    expiresAt: Attribute.DateTime;
    lifespan: Attribute.BigInteger;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'admin::transfer-token',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'admin::transfer-token',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface AdminTransferTokenPermission extends Schema.CollectionType {
  collectionName: 'strapi_transfer_token_permissions';
  info: {
    name: 'Transfer Token Permission';
    description: '';
    singularName: 'transfer-token-permission';
    pluralName: 'transfer-token-permissions';
    displayName: 'Transfer Token Permission';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    action: Attribute.String &
      Attribute.Required &
      Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    token: Attribute.Relation<
      'admin::transfer-token-permission',
      'manyToOne',
      'admin::transfer-token'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'admin::transfer-token-permission',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'admin::transfer-token-permission',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface PluginUploadFile extends Schema.CollectionType {
  collectionName: 'files';
  info: {
    singularName: 'file';
    pluralName: 'files';
    displayName: 'File';
    description: '';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    name: Attribute.String & Attribute.Required;
    alternativeText: Attribute.String;
    caption: Attribute.String;
    width: Attribute.Integer;
    height: Attribute.Integer;
    formats: Attribute.JSON;
    hash: Attribute.String & Attribute.Required;
    ext: Attribute.String;
    mime: Attribute.String & Attribute.Required;
    size: Attribute.Decimal & Attribute.Required;
    url: Attribute.String & Attribute.Required;
    previewUrl: Attribute.String;
    provider: Attribute.String & Attribute.Required;
    provider_metadata: Attribute.JSON;
    related: Attribute.Relation<'plugin::upload.file', 'morphToMany'>;
    folder: Attribute.Relation<
      'plugin::upload.file',
      'manyToOne',
      'plugin::upload.folder'
    > &
      Attribute.Private;
    folderPath: Attribute.String &
      Attribute.Required &
      Attribute.Private &
      Attribute.SetMinMax<{
        min: 1;
      }>;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'plugin::upload.file',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'plugin::upload.file',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface PluginUploadFolder extends Schema.CollectionType {
  collectionName: 'upload_folders';
  info: {
    singularName: 'folder';
    pluralName: 'folders';
    displayName: 'Folder';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    name: Attribute.String &
      Attribute.Required &
      Attribute.SetMinMax<{
        min: 1;
      }>;
    pathId: Attribute.Integer & Attribute.Required & Attribute.Unique;
    parent: Attribute.Relation<
      'plugin::upload.folder',
      'manyToOne',
      'plugin::upload.folder'
    >;
    children: Attribute.Relation<
      'plugin::upload.folder',
      'oneToMany',
      'plugin::upload.folder'
    >;
    files: Attribute.Relation<
      'plugin::upload.folder',
      'oneToMany',
      'plugin::upload.file'
    >;
    path: Attribute.String &
      Attribute.Required &
      Attribute.SetMinMax<{
        min: 1;
      }>;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'plugin::upload.folder',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'plugin::upload.folder',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface PluginI18NLocale extends Schema.CollectionType {
  collectionName: 'i18n_locale';
  info: {
    singularName: 'locale';
    pluralName: 'locales';
    collectionName: 'locales';
    displayName: 'Locale';
    description: '';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    name: Attribute.String &
      Attribute.SetMinMax<{
        min: 1;
        max: 50;
      }>;
    code: Attribute.String & Attribute.Unique;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'plugin::i18n.locale',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'plugin::i18n.locale',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface PluginUsersPermissionsPermission
  extends Schema.CollectionType {
  collectionName: 'up_permissions';
  info: {
    name: 'permission';
    description: '';
    singularName: 'permission';
    pluralName: 'permissions';
    displayName: 'Permission';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    action: Attribute.String & Attribute.Required;
    role: Attribute.Relation<
      'plugin::users-permissions.permission',
      'manyToOne',
      'plugin::users-permissions.role'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'plugin::users-permissions.permission',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'plugin::users-permissions.permission',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface PluginUsersPermissionsRole extends Schema.CollectionType {
  collectionName: 'up_roles';
  info: {
    name: 'role';
    description: '';
    singularName: 'role';
    pluralName: 'roles';
    displayName: 'Role';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    name: Attribute.String &
      Attribute.Required &
      Attribute.SetMinMaxLength<{
        minLength: 3;
      }>;
    description: Attribute.String;
    type: Attribute.String & Attribute.Unique;
    permissions: Attribute.Relation<
      'plugin::users-permissions.role',
      'oneToMany',
      'plugin::users-permissions.permission'
    >;
    users: Attribute.Relation<
      'plugin::users-permissions.role',
      'oneToMany',
      'plugin::users-permissions.user'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'plugin::users-permissions.role',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'plugin::users-permissions.role',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface PluginUsersPermissionsUser extends Schema.CollectionType {
  collectionName: 'up_users';
  info: {
    name: 'user';
    description: '';
    singularName: 'user';
    pluralName: 'users';
    displayName: 'User';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    username: Attribute.String &
      Attribute.Required &
      Attribute.Unique &
      Attribute.SetMinMaxLength<{
        minLength: 3;
      }>;
    email: Attribute.Email &
      Attribute.Required &
      Attribute.SetMinMaxLength<{
        minLength: 6;
      }>;
    provider: Attribute.String;
    password: Attribute.Password &
      Attribute.Private &
      Attribute.SetMinMaxLength<{
        minLength: 6;
      }>;
    resetPasswordToken: Attribute.String & Attribute.Private;
    confirmationToken: Attribute.String & Attribute.Private;
    confirmed: Attribute.Boolean & Attribute.DefaultTo<false>;
    blocked: Attribute.Boolean & Attribute.DefaultTo<false>;
    role: Attribute.Relation<
      'plugin::users-permissions.user',
      'manyToOne',
      'plugin::users-permissions.role'
    >;
    migration_logs: Attribute.Relation<
      'plugin::users-permissions.user',
      'oneToMany',
      'api::migration-log.migration-log'
    >;
    purchase_orders: Attribute.Relation<
      'plugin::users-permissions.user',
      'oneToMany',
      'api::purchase-order.purchase-order'
    >;
    counting_groups: Attribute.Relation<
      'plugin::users-permissions.user',
      'oneToMany',
      'api::counting-group.counting-group'
    >;
    notifications: Attribute.Relation<
      'plugin::users-permissions.user',
      'oneToMany',
      'api::notification.notification'
    >;
    socketId: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'plugin::users-permissions.user',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'plugin::users-permissions.user',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiAgreementAgreement extends Schema.CollectionType {
  collectionName: 'agreements';
  info: {
    singularName: 'agreement';
    pluralName: 'agreements';
    displayName: 'Agreements';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    actionType: Attribute.String;
    totalPrice: Attribute.Decimal;
    discountPrice: Attribute.Decimal;
    happenedAt: Attribute.String;
    saleId: Attribute.String;
    line_item: Attribute.Relation<
      'api::agreement.agreement',
      'manyToOne',
      'api::line-item.line-item'
    >;
    lineType: Attribute.String;
    orderNumber: Attribute.String;
    quantity: Attribute.Integer;
    source: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::agreement.agreement',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::agreement.agreement',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiCountingCounting extends Schema.CollectionType {
  collectionName: 'countings';
  info: {
    singularName: 'counting';
    pluralName: 'countings';
    displayName: 'Counting';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    variant: Attribute.Relation<
      'api::counting.counting',
      'manyToOne',
      'api::variant.variant'
    >;
    scannedProducts: Attribute.BigInteger;
    existingStock: Attribute.BigInteger;
    counting_group: Attribute.Relation<
      'api::counting.counting',
      'manyToOne',
      'api::counting-group.counting-group'
    >;
    barcode: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::counting.counting',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::counting.counting',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiCountingGroupCountingGroup extends Schema.CollectionType {
  collectionName: 'counting_groups';
  info: {
    singularName: 'counting-group';
    pluralName: 'counting-groups';
    displayName: 'Counting Group';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    countings: Attribute.Relation<
      'api::counting-group.counting-group',
      'oneToMany',
      'api::counting.counting'
    >;
    warehouse_destination: Attribute.Relation<
      'api::counting-group.counting-group',
      'manyToOne',
      'api::warehouse-destination.warehouse-destination'
    >;
    status: Attribute.Enumeration<['in-progress', 'completed']>;
    purchase_order: Attribute.Relation<
      'api::counting-group.counting-group',
      'oneToOne',
      'api::purchase-order.purchase-order'
    >;
    order: Attribute.Relation<
      'api::counting-group.counting-group',
      'oneToOne',
      'api::order.order'
    >;
    type: Attribute.Enumeration<['few', 'whole', 'productType']>;
    adjustedStock: Attribute.String;
    productTypes: Attribute.JSON;
    users_permissions_user: Attribute.Relation<
      'api::counting-group.counting-group',
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::counting-group.counting-group',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::counting-group.counting-group',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiCronJobLogCronJobLog extends Schema.CollectionType {
  collectionName: 'cron_job_logs';
  info: {
    singularName: 'cron-job-log';
    pluralName: 'cron-job-logs';
    displayName: 'Cron Job Logs';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    variant: Attribute.Relation<
      'api::cron-job-log.cron-job-log',
      'manyToOne',
      'api::variant.variant'
    >;
    prevStock: Attribute.String;
    newStock: Attribute.String;
    reason: Attribute.String;
    cronJobStart: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::cron-job-log.cron-job-log',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::cron-job-log.cron-job-log',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiCustomerCustomer extends Schema.CollectionType {
  collectionName: 'customers';
  info: {
    singularName: 'customer';
    pluralName: 'customers';
    displayName: 'Customer';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    email: Attribute.String;
    name: Attribute.String;
    address1: Attribute.String;
    address2: Attribute.String;
    city: Attribute.String;
    country: Attribute.String;
    phone: Attribute.String;
    zip: Attribute.String;
    order: Attribute.Relation<
      'api::customer.customer',
      'oneToOne',
      'api::order.order'
    >;
    shop: Attribute.Relation<
      'api::customer.customer',
      'manyToOne',
      'api::shop.shop'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::customer.customer',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::customer.customer',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiFailedProductFailedProduct extends Schema.CollectionType {
  collectionName: 'failed_products';
  info: {
    singularName: 'failed-product';
    pluralName: 'failed-products';
    displayName: 'Failed Products';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    productId: Attribute.String;
    variantId: Attribute.String;
    sku: Attribute.String;
    size: Attribute.String;
    title: Attribute.String;
    type: Attribute.String;
    reason: Attribute.Text;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::failed-product.failed-product',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::failed-product.failed-product',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiLineItemLineItem extends Schema.CollectionType {
  collectionName: 'line_items';
  info: {
    singularName: 'line-item';
    pluralName: 'line-items';
    displayName: 'Line-Item';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    item_id: Attribute.String & Attribute.Unique;
    quantity: Attribute.Integer;
    name: Attribute.String;
    sku: Attribute.String;
    price: Attribute.Decimal;
    product_id: Attribute.String;
    size: Attribute.String;
    title: Attribute.String;
    order: Attribute.Relation<
      'api::line-item.line-item',
      'manyToOne',
      'api::order.order'
    >;
    image_url: Attribute.String;
    shop: Attribute.Relation<
      'api::line-item.line-item',
      'manyToOne',
      'api::shop.shop'
    >;
    purchase_orders_items: Attribute.Relation<
      'api::line-item.line-item',
      'oneToMany',
      'api::purchase-orders-item.purchase-orders-item'
    >;
    refund_line_items: Attribute.Relation<
      'api::line-item.line-item',
      'oneToMany',
      'api::refund-line-item.refund-line-item'
    >;
    discountPrice: Attribute.Decimal;
    agreements: Attribute.Relation<
      'api::line-item.line-item',
      'oneToMany',
      'api::agreement.agreement'
    >;
    variant: Attribute.Relation<
      'api::line-item.line-item',
      'manyToOne',
      'api::variant.variant'
    >;
    variant_id: Attribute.String;
    returnedPOI: Attribute.JSON;
    fulfillmentLocation: Attribute.String;
    fulfillmentStatus: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::line-item.line-item',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::line-item.line-item',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiMigrationLogMigrationLog extends Schema.CollectionType {
  collectionName: 'migration_logs';
  info: {
    singularName: 'migration-log';
    pluralName: 'migration-logs';
    displayName: 'Migration Logs';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    type: Attribute.String;
    users_permissions_user: Attribute.Relation<
      'api::migration-log.migration-log',
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::migration-log.migration-log',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::migration-log.migration-log',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiNotificationNotification extends Schema.CollectionType {
  collectionName: 'notifications';
  info: {
    singularName: 'notification';
    pluralName: 'notifications';
    displayName: 'Notifications';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    user: Attribute.Relation<
      'api::notification.notification',
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    purchase_order: Attribute.Relation<
      'api::notification.notification',
      'manyToOne',
      'api::purchase-order.purchase-order'
    >;
    reason: Attribute.String;
    read: Attribute.Boolean & Attribute.DefaultTo<false>;
    key: Attribute.String;
    type: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::notification.notification',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::notification.notification',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiOrderOrder extends Schema.CollectionType {
  collectionName: 'orders';
  info: {
    singularName: 'order';
    pluralName: 'orders';
    displayName: 'Order';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    shopify_order_id: Attribute.String & Attribute.Unique;
    shopify_order_number: Attribute.String & Attribute.Unique;
    financial_status: Attribute.String;
    fulfilment_status: Attribute.String;
    total_price: Attribute.String;
    customer: Attribute.Relation<
      'api::order.order',
      'oneToOne',
      'api::customer.customer'
    >;
    line_items: Attribute.Relation<
      'api::order.order',
      'oneToMany',
      'api::line-item.line-item'
    >;
    createdAtShopify: Attribute.String;
    purchase_orders_items: Attribute.Relation<
      'api::order.order',
      'oneToMany',
      'api::purchase-orders-item.purchase-orders-item'
    >;
    type: Attribute.String;
    shop: Attribute.Relation<'api::order.order', 'manyToOne', 'api::shop.shop'>;
    location_id: Attribute.String;
    location_name: Attribute.String;
    counting_group: Attribute.Relation<
      'api::order.order',
      'oneToOne',
      'api::counting-group.counting-group'
    >;
    returnStatus: Attribute.String;
    discountPrice: Attribute.Decimal;
    refunds: Attribute.Relation<
      'api::order.order',
      'oneToMany',
      'api::refund.refund'
    >;
    pos_location: Attribute.String;
    createdAtShopifyWithTime: Attribute.String;
    sourceName: Attribute.String;
    cancelled: Attribute.Boolean & Attribute.DefaultTo<false>;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::order.order',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::order.order',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiOrderLogsOrderLogs extends Schema.CollectionType {
  collectionName: 'orders_logs';
  info: {
    singularName: 'order-logs';
    pluralName: 'orders-logs';
    displayName: 'Order Logs';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    reason: Attribute.String;
    payload: Attribute.JSON;
    happenedAt: Attribute.DateTime;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::order-logs.order-logs',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::order-logs.order-logs',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiPresetPreset extends Schema.CollectionType {
  collectionName: 'presets';
  info: {
    singularName: 'preset';
    pluralName: 'presets';
    displayName: 'Presets';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    size: Attribute.Decimal;
    presets_group: Attribute.Relation<
      'api::preset.preset',
      'manyToOne',
      'api::presets-group.presets-group'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::preset.preset',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::preset.preset',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiPresetsGroupPresetsGroup extends Schema.CollectionType {
  collectionName: 'presets_groups';
  info: {
    singularName: 'presets-group';
    pluralName: 'presets-groups';
    displayName: 'Presets Group';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    name: Attribute.String;
    presets: Attribute.Relation<
      'api::presets-group.presets-group',
      'oneToMany',
      'api::preset.preset'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::presets-group.presets-group',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::presets-group.presets-group',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiProductProduct extends Schema.CollectionType {
  collectionName: 'products';
  info: {
    singularName: 'product';
    pluralName: 'products';
    displayName: 'Product';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    name: Attribute.String;
    make: Attribute.String;
    model: Attribute.String;
    brand: Attribute.String;
    gender: Attribute.String;
    color: Attribute.String;
    image_url: Attribute.String;
    variants: Attribute.Relation<
      'api::product.product',
      'oneToMany',
      'api::variant.variant'
    >;
    sku: Attribute.String;
    type: Attribute.String;
    shopify_product_id: Attribute.String & Attribute.Unique;
    productType: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::product.product',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::product.product',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiPurchaseOrderPurchaseOrder extends Schema.CollectionType {
  collectionName: 'purchase_orders';
  info: {
    singularName: 'purchase-order';
    pluralName: 'purchase-orders';
    displayName: 'Purchase Orders';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    purchase_orders_items: Attribute.Relation<
      'api::purchase-order.purchase-order',
      'oneToMany',
      'api::purchase-orders-item.purchase-orders-item'
    >;
    reference: Attribute.String;
    note: Attribute.String;
    shipment_date: Attribute.Date;
    shipping_carrier: Attribute.String;
    currency: Attribute.String & Attribute.Required;
    supplier: Attribute.Relation<
      'api::purchase-order.purchase-order',
      'oneToOne',
      'api::supplier.supplier'
    >;
    warehouse_destination: Attribute.Relation<
      'api::purchase-order.purchase-order',
      'manyToOne',
      'api::warehouse-destination.warehouse-destination'
    >;
    tracking_number: Attribute.String;
    status: Attribute.Enumeration<['draft', 'created', 'received']>;
    counting_group: Attribute.Relation<
      'api::purchase-order.purchase-order',
      'oneToOne',
      'api::counting-group.counting-group'
    >;
    isEditing: Attribute.Boolean;
    users_permissions_user: Attribute.Relation<
      'api::purchase-order.purchase-order',
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    shipping_cost: Attribute.Decimal;
    createdFrom: Attribute.String;
    receivedAt: Attribute.String;
    createdStatusSetAt: Attribute.String;
    isLocked: Attribute.Boolean & Attribute.DefaultTo<false>;
    socketId: Attribute.String;
    notifications: Attribute.Relation<
      'api::purchase-order.purchase-order',
      'oneToMany',
      'api::notification.notification'
    >;
    receivedBy: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::purchase-order.purchase-order',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::purchase-order.purchase-order',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiPurchaseOrdersItemPurchaseOrdersItem
  extends Schema.CollectionType {
  collectionName: 'purchase_orders_items';
  info: {
    singularName: 'purchase-orders-item';
    pluralName: 'purchase-orders-items';
    displayName: 'Purchase Orders Items';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    sku: Attribute.String;
    name: Attribute.String;
    purchasePrice: Attribute.Decimal;
    payment_type: Attribute.Enumeration<['VAT', 'MARGIN', 'VAT0']>;
    order: Attribute.Relation<
      'api::purchase-orders-item.purchase-orders-item',
      'manyToOne',
      'api::order.order'
    >;
    variant: Attribute.Relation<
      'api::purchase-orders-item.purchase-orders-item',
      'manyToOne',
      'api::variant.variant'
    >;
    purchase_order: Attribute.Relation<
      'api::purchase-orders-item.purchase-orders-item',
      'manyToOne',
      'api::purchase-order.purchase-order'
    >;
    warehouse_destination: Attribute.Relation<
      'api::purchase-orders-item.purchase-orders-item',
      'manyToOne',
      'api::warehouse-destination.warehouse-destination'
    >;
    line_item: Attribute.Relation<
      'api::purchase-orders-item.purchase-orders-item',
      'manyToOne',
      'api::line-item.line-item'
    >;
    shipping_cost: Attribute.Decimal;
    linkedAt: Attribute.String;
    source: Attribute.String;
    stock_moving_histories: Attribute.Relation<
      'api::purchase-orders-item.purchase-orders-item',
      'oneToMany',
      'api::stock-moving-history.stock-moving-history'
    >;
    stockWhileLinking: Attribute.JSON;
    linkedReason: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::purchase-orders-item.purchase-orders-item',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::purchase-orders-item.purchase-orders-item',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiRefundRefund extends Schema.CollectionType {
  collectionName: 'refunds';
  info: {
    singularName: 'refund';
    pluralName: 'refunds';
    displayName: 'Refunds';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    refundId: Attribute.String & Attribute.Unique;
    createdAtShopify: Attribute.String;
    status: Attribute.String;
    returnQuantity: Attribute.Integer;
    order: Attribute.Relation<
      'api::refund.refund',
      'manyToOne',
      'api::order.order'
    >;
    refund_line_items: Attribute.Relation<
      'api::refund.refund',
      'oneToMany',
      'api::refund-line-item.refund-line-item'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::refund.refund',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::refund.refund',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiRefundLineItemRefundLineItem extends Schema.CollectionType {
  collectionName: 'refund_line_items';
  info: {
    singularName: 'refund-line-item';
    pluralName: 'refund-line-items';
    displayName: 'RefundLineItems';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    shopify_refund_line_item_id: Attribute.String & Attribute.Unique;
    restockType: Attribute.String;
    quantity: Attribute.Integer;
    line_item: Attribute.Relation<
      'api::refund-line-item.refund-line-item',
      'manyToOne',
      'api::line-item.line-item'
    >;
    refundPrice: Attribute.Decimal;
    refund: Attribute.Relation<
      'api::refund-line-item.refund-line-item',
      'manyToOne',
      'api::refund.refund'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::refund-line-item.refund-line-item',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::refund-line-item.refund-line-item',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiShopShop extends Schema.CollectionType {
  collectionName: 'shops';
  info: {
    singularName: 'shop';
    pluralName: 'shops';
    displayName: 'Shop';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    apiKey: Attribute.String & Attribute.Unique;
    shop_name: Attribute.String;
    storeUrl: Attribute.String & Attribute.Unique;
    customers: Attribute.Relation<
      'api::shop.shop',
      'oneToMany',
      'api::customer.customer'
    >;
    line_items: Attribute.Relation<
      'api::shop.shop',
      'oneToMany',
      'api::line-item.line-item'
    >;
    orders: Attribute.Relation<
      'api::shop.shop',
      'oneToMany',
      'api::order.order'
    >;
    order_id: Attribute.BigInteger;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<'api::shop.shop', 'oneToOne', 'admin::user'> &
      Attribute.Private;
    updatedBy: Attribute.Relation<'api::shop.shop', 'oneToOne', 'admin::user'> &
      Attribute.Private;
  };
}

export interface ApiStockAdjustmentStockAdjustment
  extends Schema.CollectionType {
  collectionName: 'stock_adjustments';
  info: {
    singularName: 'stock-adjustment';
    pluralName: 'stock-adjustments';
    displayName: 'Stock Adjustments';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    sku: Attribute.String;
    name: Attribute.String;
    variantId: Attribute.String;
    productId: Attribute.String;
    adjustmentStatus: Attribute.Enumeration<
      ['adjusted', 'in-progress', 'error']
    >;
    response: Attribute.Text;
    source: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::stock-adjustment.stock-adjustment',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::stock-adjustment.stock-adjustment',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiStockAdjustmentLogStockAdjustmentLog
  extends Schema.CollectionType {
  collectionName: 'stock_adjustment_logs';
  info: {
    singularName: 'stock-adjustment-log';
    pluralName: 'stock-adjustment-logs';
    displayName: 'Stock Adjustment Logs';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    purchase_orders_item_id: Attribute.String;
    variant_id: Attribute.String;
    product_id: Attribute.String;
    payload: Attribute.JSON;
    reason: Attribute.String;
    happenedAt: Attribute.DateTime;
    response: Attribute.JSON;
    error: Attribute.Text;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::stock-adjustment-log.stock-adjustment-log',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::stock-adjustment-log.stock-adjustment-log',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiStockMovingHistoryStockMovingHistory
  extends Schema.CollectionType {
  collectionName: 'stock_moving_histories';
  info: {
    singularName: 'stock-moving-history';
    pluralName: 'stock-moving-histories';
    displayName: 'Stock Moving History';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    purchase_orders_item: Attribute.Relation<
      'api::stock-moving-history.stock-moving-history',
      'manyToOne',
      'api::purchase-orders-item.purchase-orders-item'
    >;
    userRemarks: Attribute.String;
    to_warehouse: Attribute.Relation<
      'api::stock-moving-history.stock-moving-history',
      'manyToOne',
      'api::warehouse-destination.warehouse-destination'
    >;
    from_warehouse: Attribute.Relation<
      'api::stock-moving-history.stock-moving-history',
      'manyToOne',
      'api::warehouse-destination.warehouse-destination'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::stock-moving-history.stock-moving-history',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::stock-moving-history.stock-moving-history',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiSupplierSupplier extends Schema.CollectionType {
  collectionName: 'suppliers';
  info: {
    singularName: 'supplier';
    pluralName: 'suppliers';
    displayName: 'Supplier';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    name: Attribute.String & Attribute.Unique;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::supplier.supplier',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::supplier.supplier',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiTrackingTriggerTrackingTrigger
  extends Schema.CollectionType {
  collectionName: 'tracking_triggers';
  info: {
    singularName: 'tracking-trigger';
    pluralName: 'tracking-triggers';
    displayName: 'Tracking Triggers';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    tiggered: Attribute.Boolean & Attribute.DefaultTo<false>;
    payload: Attribute.JSON;
    sku: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::tracking-trigger.tracking-trigger',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::tracking-trigger.tracking-trigger',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiUnSyncedStockUnSyncedStock extends Schema.CollectionType {
  collectionName: 'un_synced_stocks';
  info: {
    singularName: 'un-synced-stock';
    pluralName: 'un-synced-stocks';
    displayName: 'Un Synced Stock';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    variant: Attribute.Relation<
      'api::un-synced-stock.un-synced-stock',
      'manyToOne',
      'api::variant.variant'
    >;
    stockAtAse: Attribute.String;
    stockAtShopify: Attribute.String;
    location: Attribute.String;
    inventoryItemId: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::un-synced-stock.un-synced-stock',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::un-synced-stock.un-synced-stock',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiUnSyncedStockConfigurationUnSyncedStockConfiguration
  extends Schema.SingleType {
  collectionName: 'un_synced_stock_configurations';
  info: {
    singularName: 'un-synced-stock-configuration';
    pluralName: 'un-synced-stock-configurations';
    displayName: 'Un Synced Stock Configuration';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    checkingStockSync: Attribute.Boolean;
    startedAt: Attribute.DateTime;
    completedAt: Attribute.DateTime;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::un-synced-stock-configuration.un-synced-stock-configuration',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::un-synced-stock-configuration.un-synced-stock-configuration',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiUploadFileUploadFile extends Schema.SingleType {
  collectionName: 'upload_files';
  info: {
    singularName: 'upload-file';
    pluralName: 'upload-files';
    displayName: 'upload-file';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    fileJson: Attribute.JSON;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::upload-file.upload-file',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::upload-file.upload-file',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiVariantVariant extends Schema.CollectionType {
  collectionName: 'variants';
  info: {
    singularName: 'variant';
    pluralName: 'variants';
    displayName: 'Variant';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    sku: Attribute.String & Attribute.Required;
    price: Attribute.Decimal;
    barcode: Attribute.String;
    purchase_orders_items: Attribute.Relation<
      'api::variant.variant',
      'oneToMany',
      'api::purchase-orders-item.purchase-orders-item'
    >;
    type: Attribute.String;
    product: Attribute.Relation<
      'api::variant.variant',
      'manyToOne',
      'api::product.product'
    >;
    size: Attribute.String;
    cron_job_logs: Attribute.Relation<
      'api::variant.variant',
      'oneToMany',
      'api::cron-job-log.cron-job-log'
    >;
    countings: Attribute.Relation<
      'api::variant.variant',
      'oneToMany',
      'api::counting.counting'
    >;
    shopify_variant_id: Attribute.String & Attribute.Unique;
    inventoryItemId: Attribute.String;
    line_items: Attribute.Relation<
      'api::variant.variant',
      'oneToMany',
      'api::line-item.line-item'
    >;
    shopify_product_id: Attribute.String;
    name: Attribute.String;
    image_url: Attribute.String;
    variant_sync_queues: Attribute.Relation<
      'api::variant.variant',
      'oneToMany',
      'api::variant-sync-queue.variant-sync-queue'
    >;
    un_synced_stocks: Attribute.Relation<
      'api::variant.variant',
      'oneToMany',
      'api::un-synced-stock.un-synced-stock'
    >;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::variant.variant',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::variant.variant',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiVariantSyncQueueVariantSyncQueue
  extends Schema.CollectionType {
  collectionName: 'variant_sync_queues';
  info: {
    singularName: 'variant-sync-queue';
    pluralName: 'variant-sync-queues';
    displayName: 'Variant Sync Queue';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    variant: Attribute.Relation<
      'api::variant-sync-queue.variant-sync-queue',
      'manyToOne',
      'api::variant.variant'
    >;
    source: Attribute.String & Attribute.Required;
    task: Attribute.String & Attribute.Required;
    status: Attribute.Boolean & Attribute.DefaultTo<false>;
    statusUpdatedAt: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::variant-sync-queue.variant-sync-queue',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::variant-sync-queue.variant-sync-queue',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiWarehouseDestinationWarehouseDestination
  extends Schema.CollectionType {
  collectionName: 'warehouse_destinations';
  info: {
    singularName: 'warehouse-destination';
    pluralName: 'warehouse-destinations';
    displayName: 'Warehouse Destination';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    name: Attribute.String;
    purchase_orders: Attribute.Relation<
      'api::warehouse-destination.warehouse-destination',
      'oneToMany',
      'api::purchase-order.purchase-order'
    >;
    purchase_orders_items: Attribute.Relation<
      'api::warehouse-destination.warehouse-destination',
      'oneToMany',
      'api::purchase-orders-item.purchase-orders-item'
    >;
    counting_groups: Attribute.Relation<
      'api::warehouse-destination.warehouse-destination',
      'oneToMany',
      'api::counting-group.counting-group'
    >;
    to_stock_moving_histories: Attribute.Relation<
      'api::warehouse-destination.warehouse-destination',
      'oneToMany',
      'api::stock-moving-history.stock-moving-history'
    >;
    from_stock_moving_histories: Attribute.Relation<
      'api::warehouse-destination.warehouse-destination',
      'oneToMany',
      'api::stock-moving-history.stock-moving-history'
    >;
    shopify_warehouse_id: Attribute.String;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::warehouse-destination.warehouse-destination',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::warehouse-destination.warehouse-destination',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiWebhookConfigurationWebhookConfiguration
  extends Schema.CollectionType {
  collectionName: 'webhook_configurations';
  info: {
    singularName: 'webhook-configuration';
    pluralName: 'webhook-configurations';
    displayName: 'Webhook Configuration';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    webhook: Attribute.String;
    disabled: Attribute.Boolean;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::webhook-configuration.webhook-configuration',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::webhook-configuration.webhook-configuration',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiWebhookLogWebhookLog extends Schema.CollectionType {
  collectionName: 'webhook_logs';
  info: {
    singularName: 'webhook-log';
    pluralName: 'webhook-logs';
    displayName: 'Webhook Logs';
    description: '';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    source: Attribute.String;
    reason: Attribute.Text &
      Attribute.SetMinMaxLength<{
        maxLength: 1000000;
      }>;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::webhook-log.webhook-log',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::webhook-log.webhook-log',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

export interface ApiWebhookTriggerLogWebhookTriggerLog
  extends Schema.CollectionType {
  collectionName: 'webhook_trigger_logs';
  info: {
    singularName: 'webhook-trigger-log';
    pluralName: 'webhook-trigger-logs';
    displayName: 'Webhook Trigger Logs';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    type: Attribute.String;
    triggeredAt: Attribute.String;
    payload: Attribute.JSON;
    createdAt: Attribute.DateTime;
    updatedAt: Attribute.DateTime;
    publishedAt: Attribute.DateTime;
    createdBy: Attribute.Relation<
      'api::webhook-trigger-log.webhook-trigger-log',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
    updatedBy: Attribute.Relation<
      'api::webhook-trigger-log.webhook-trigger-log',
      'oneToOne',
      'admin::user'
    > &
      Attribute.Private;
  };
}

declare module '@strapi/types' {
  export module Shared {
    export interface ContentTypes {
      'admin::permission': AdminPermission;
      'admin::user': AdminUser;
      'admin::role': AdminRole;
      'admin::api-token': AdminApiToken;
      'admin::api-token-permission': AdminApiTokenPermission;
      'admin::transfer-token': AdminTransferToken;
      'admin::transfer-token-permission': AdminTransferTokenPermission;
      'plugin::upload.file': PluginUploadFile;
      'plugin::upload.folder': PluginUploadFolder;
      'plugin::i18n.locale': PluginI18NLocale;
      'plugin::users-permissions.permission': PluginUsersPermissionsPermission;
      'plugin::users-permissions.role': PluginUsersPermissionsRole;
      'plugin::users-permissions.user': PluginUsersPermissionsUser;
      'api::agreement.agreement': ApiAgreementAgreement;
      'api::counting.counting': ApiCountingCounting;
      'api::counting-group.counting-group': ApiCountingGroupCountingGroup;
      'api::cron-job-log.cron-job-log': ApiCronJobLogCronJobLog;
      'api::customer.customer': ApiCustomerCustomer;
      'api::failed-product.failed-product': ApiFailedProductFailedProduct;
      'api::line-item.line-item': ApiLineItemLineItem;
      'api::migration-log.migration-log': ApiMigrationLogMigrationLog;
      'api::notification.notification': ApiNotificationNotification;
      'api::order.order': ApiOrderOrder;
      'api::order-logs.order-logs': ApiOrderLogsOrderLogs;
      'api::preset.preset': ApiPresetPreset;
      'api::presets-group.presets-group': ApiPresetsGroupPresetsGroup;
      'api::product.product': ApiProductProduct;
      'api::purchase-order.purchase-order': ApiPurchaseOrderPurchaseOrder;
      'api::purchase-orders-item.purchase-orders-item': ApiPurchaseOrdersItemPurchaseOrdersItem;
      'api::refund.refund': ApiRefundRefund;
      'api::refund-line-item.refund-line-item': ApiRefundLineItemRefundLineItem;
      'api::shop.shop': ApiShopShop;
      'api::stock-adjustment.stock-adjustment': ApiStockAdjustmentStockAdjustment;
      'api::stock-adjustment-log.stock-adjustment-log': ApiStockAdjustmentLogStockAdjustmentLog;
      'api::stock-moving-history.stock-moving-history': ApiStockMovingHistoryStockMovingHistory;
      'api::supplier.supplier': ApiSupplierSupplier;
      'api::tracking-trigger.tracking-trigger': ApiTrackingTriggerTrackingTrigger;
      'api::un-synced-stock.un-synced-stock': ApiUnSyncedStockUnSyncedStock;
      'api::un-synced-stock-configuration.un-synced-stock-configuration': ApiUnSyncedStockConfigurationUnSyncedStockConfiguration;
      'api::upload-file.upload-file': ApiUploadFileUploadFile;
      'api::variant.variant': ApiVariantVariant;
      'api::variant-sync-queue.variant-sync-queue': ApiVariantSyncQueueVariantSyncQueue;
      'api::warehouse-destination.warehouse-destination': ApiWarehouseDestinationWarehouseDestination;
      'api::webhook-configuration.webhook-configuration': ApiWebhookConfigurationWebhookConfiguration;
      'api::webhook-log.webhook-log': ApiWebhookLogWebhookLog;
      'api::webhook-trigger-log.webhook-trigger-log': ApiWebhookTriggerLogWebhookTriggerLog;
    }
  }
}
