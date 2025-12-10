require('dotenv').config();
const COS = require('cos-nodejs-sdk-v5');
const fs = require('fs');
const path = require('path');
const { COS_BUCKET, COS_REGION } = require('./app/utils/cos_config');

const secretId = process.env.TENCENT_SECRET_ID;
const secretKey = process.env.TENCENT_SECRET_KEY;

if (!secretId || !secretKey) {
  console.error('Missing COS credentials. Please populate TENCENT_SECRET_ID and TENCENT_SECRET_KEY.');
  process.exit(1);
}

const filePath = path.resolve('test-1h-audio.m4a');
if (!fs.existsSync(filePath)) {
  console.error('Audio file not found:', filePath);
  process.exit(1);
}

const fileStats = fs.statSync(filePath);
console.log('Preparing to upload file:', filePath);
console.log('File size (bytes):', fileStats.size);

const audioData = fs.readFileSync(filePath);
const cos = new COS({
  SecretId: secretId,
  SecretKey: secretKey
});

const key = `manual-tests/${Date.now()}-test-1h-audio.m4a`;
console.log('Uploading to bucket', COS_BUCKET, 'region', COS_REGION, 'key', key);

cos.putObject({
  Bucket: COS_BUCKET,
  Region: COS_REGION,
  Key: key,
  Body: audioData,
  ContentType: 'audio/mp4',
  onProgress(progressData) {
    const percent = progressData.total ? (progressData.loaded / progressData.total) * 100 : 0;
    process.stdout.write(`\rProgress: ${percent.toFixed(2)}%`);
  }
}, (err, data) => {
  if (err) {
    console.error('\nUpload failed:', err);
    process.exit(1);
  }

  console.log('\nUpload succeeded. COS response:', data);
  const url = `https://${COS_BUCKET}.cos.${COS_REGION}.myqcloud.com/${key}`;
  console.log('Public URL:', url);
  process.exit(0);
});
