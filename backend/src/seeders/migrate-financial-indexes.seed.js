import 'dotenv/config';
import mongoose from 'mongoose';
import Payment from '../modules/payment/payment.model.js';
import ElectricityBill from '../modules/electricBill/electricBill.model.js';
import DepositTransaction from '../modules/deposit/depositTransaction.model.js';

const sameIndexKey = (actual, expected) =>
  JSON.stringify(Object.entries(actual)) === JSON.stringify(Object.entries(expected));

const assertNoDuplicates = async (collection, fields, label, filter = {}) => {
  const grouped = await collection
    .aggregate([
      ...(Object.keys(filter).length ? [{ $match: filter }] : []),
      { $group: { _id: fields, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
      { $limit: 1 },
    ])
    .toArray();
  if (grouped.length) {
    throw new Error(`Duplicate ${label} values exist; resolve them before creating unique indexes`);
  }
};

const ensureUniqueIndex = async (collection, key, options) => {
  const indexes = await collection.indexes();
  if (
    !indexes.some(
      (index) =>
        index.unique &&
        sameIndexKey(index.key, key) &&
        JSON.stringify(index.partialFilterExpression || null) ===
          JSON.stringify(options.partialFilterExpression || null),
    )
  ) {
    await collection.createIndex(key, options);
  }
};

const ensureCollectionExists = async (collectionName) => {
  const exists = await mongoose.connection.db
    .listCollections({ name: collectionName }, { nameOnly: true })
    .hasNext();
  if (!exists) await mongoose.connection.db.createCollection(collectionName);
};

const migrateFinancialIndexes = async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured');
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false });

  await ensureCollectionExists(ElectricityBill.collection.collectionName);
  const bills = ElectricityBill.collection;
  await assertNoDuplicates(
    bills,
    {
      tenantId: '$tenantId',
      propertyId: '$propertyId',
      roomId: '$roomId',
      billingMonth: '$billingMonth',
      billingYear: '$billingYear',
    },
    'electricity bill tenant/property/room/month/year',
  );
  const billIndexes = await bills.indexes();
  const previousBillIndex = billIndexes.find(
    (index) =>
      index.unique && sameIndexKey(index.key, { tenantId: 1, billingMonth: 1, billingYear: 1 }),
  );
  if (previousBillIndex) await bills.dropIndex(previousBillIndex.name);
  await ensureUniqueIndex(
    bills,
    { tenantId: 1, propertyId: 1, roomId: 1, billingMonth: 1, billingYear: 1 },
    { unique: true, name: 'tenant_property_room_billing_period_unique' },
  );

  await ensureCollectionExists(Payment.collection.collectionName);
  const payments = Payment.collection;
  await assertNoDuplicates(
    payments,
    { transactionId: '$transactionId' },
    'payment transaction ID',
    { transactionId: { $type: 'string' } },
  );
  await assertNoDuplicates(
    payments,
    { providerOrderId: '$providerOrderId' },
    'payment provider order ID',
    { providerOrderId: { $type: 'string' } },
  );
  await ensureUniqueIndex(
    payments,
    { transactionId: 1 },
    {
      unique: true,
      partialFilterExpression: { transactionId: { $type: 'string' } },
      name: 'payment_transaction_id_unique',
    },
  );
  await ensureUniqueIndex(
    payments,
    { providerOrderId: 1 },
    {
      unique: true,
      partialFilterExpression: { providerOrderId: { $type: 'string' } },
      name: 'payment_provider_order_id_unique',
    },
  );

  await ensureCollectionExists(DepositTransaction.collection.collectionName);
  const depositTransactions = DepositTransaction.collection;
  await assertNoDuplicates(
    depositTransactions,
    { depositId: '$depositId', reference: '$reference' },
    'deposit transaction reference',
    { reference: { $type: 'string' } },
  );
  await ensureUniqueIndex(
    depositTransactions,
    { depositId: 1, reference: 1 },
    {
      unique: true,
      partialFilterExpression: { reference: { $type: 'string' } },
      name: 'deposit_reference_unique',
    },
  );

  console.log('Financial unique indexes migrated successfully');
};

migrateFinancialIndexes()
  .catch((error) => {
    console.error('Financial index migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
