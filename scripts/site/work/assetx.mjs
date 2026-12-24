export default (k) => [
  k.text('One laptop, one holder', [
    'AssetX keeps track of company hardware: who has what, what is being repaired, what was done to it. Built for a database hackathon with React, Express and MySQL.',
    'Same subject as <a href="/projects/asset-manager">Asset Manager</a>, different point: that one predicts service with a model, this one is about the database itself.',
  ]),
  k.film('hero', 'The eight tables of AssetX lighting up with their foreign keys', 'The whole schema, one table at a time.'),
  k.demo('Eight tables', [
    'Touch a table. The lines are its foreign keys, the columns that point at rows somewhere else.',
  ], `<div class="ax"></div>`),
  k.code({ file: 'backend/controllers/allocationController.js', href: 'https://github.com/yoshik08/dbms-hackathon/blob/main/backend/controllers/allocationController.js', lang: 'js', note: ['Two people can try to hand out the same laptop at once. The request opens a <b>transaction</b> and reads the asset with <b>FOR UPDATE</b>, which locks that row until the decision is written.'], src: `
await connection.beginTransaction();

// 1. Lock and check asset status (SELECT FOR UPDATE)
const [assetRows] = await connection.query(
  'SELECT id, asset_tag, asset_name, status FROM assets WHERE id = ? FOR UPDATE',
  [asset_id]
);

if (assetRows.length === 0) {
  await connection.rollback();
  return res.status(404).json({ success: false, message: 'Asset not found.' });
}` }),
];
