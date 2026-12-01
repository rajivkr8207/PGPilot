import dotenv from 'dotenv';
dotenv.config();

const Config = {
  port: process.env.PORT,
  env: process.env.NODE_ENV,
  mongodb_uri: process.env.MONGODB_URI,
  Node_ENV: process.env.NODE_ENV,

  jwt_access_secret: process.env.JWT_ACCESS_SECRET,
  jwt_access_expires_in: process.env.JWT_ACCESS_EXPIRES_IN,
  jwt_refresh_secret: process.env.JWT_REFRESH_SECRET,
  jwt_refresh_expires_in: process.env.JWT_REFRESH_EXPIRES_IN,

  image_kit: process.env.IMAGE_KIT_PRIVATE_KEY,

  frontend_url: process.env.FRONTEND_URL,

  smtp_host: process.env.SMTP_HOST,
  smtp_user: process.env.SMTP_USER,
  smtp_pass: process.env.SMTP_PASS,

  razorpay_key_id: process.env.RAZORPAY_KEY_ID,
  razorpay_key_secret: process.env.RAZORPAY_KEY_SECRET,
};

export default Config;
