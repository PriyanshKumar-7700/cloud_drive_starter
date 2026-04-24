const AWS = require('aws-sdk');
const fs = require('fs');
const path = require('path');

const uploadsDir = path.join(__dirname, '..', 'uploads');

const isPlaceholderValue = (value) => {
  return !value || value.includes('your_') || value.includes('example.com');
};

const hasAwsConfig = !!(
  process.env.AWS_ACCESS_KEY &&
  process.env.AWS_SECRET_KEY &&
  process.env.S3_BUCKET &&
  !isPlaceholderValue(process.env.AWS_ACCESS_KEY) &&
  !isPlaceholderValue(process.env.AWS_SECRET_KEY) &&
  !isPlaceholderValue(process.env.S3_BUCKET)
);

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const s3 = hasAwsConfig
  ? new AWS.S3({
      accessKeyId: process.env.AWS_ACCESS_KEY,
      secretAccessKey: process.env.AWS_SECRET_KEY
    })
  : null;

const saveFileLocally = async (file, filename) => {
  const safeKey = `${Date.now()}-${filename}`;
  const filePath = path.join(uploadsDir, safeKey);
  await fs.promises.writeFile(filePath, file.buffer);
  return { Key: safeKey };
};

const uploadFileToS3 = async (file, filename) => {
  if (hasAwsConfig) {
    try {
      const params = {
        Bucket: process.env.S3_BUCKET,
        Key: filename,
        Body: file.buffer
      };
      return await s3.upload(params).promise();
    } catch (error) {
      console.warn('AWS upload failed, falling back to local storage:', error.message || error);
      return saveFileLocally(file, filename);
    }
  }

  return saveFileLocally(file, filename);
};

const downloadFileFromS3 = (key) => {
  if (hasAwsConfig) {
    const params = {
      Bucket: process.env.S3_BUCKET,
      Key: key,
      Expires: 3600
    };
    return s3.getSignedUrl('get_object', params);
  }

  const serverUrl = process.env.SERVER_URL || 'http://localhost:5001';
  return `${serverUrl}/uploads/${encodeURIComponent(key)}`;
};

const deleteFileFromS3 = async (key) => {
  if (hasAwsConfig) {
    const params = {
      Bucket: process.env.S3_BUCKET,
      Key: key
    };
    return s3.deleteObject(params).promise();
  }

  const filePath = path.join(uploadsDir, key);
  if (fs.existsSync(filePath)) {
    await fs.promises.unlink(filePath);
  }
};

module.exports = { uploadFileToS3, saveFileLocally, downloadFileFromS3, deleteFileFromS3 };