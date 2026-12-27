/**
 * Safe Cleanup Script: Remove ONLY Seeded Dummy Data + Ensure Official Shibra Hero Banner
 *
 * Removes records created by seed-professional.js:
 * - Categories with exact seeded slugs or placehold.co images
 * - Brands with exact seeded slugs or placehold.co logos
 * - Products with exact seeded SKUs/slugs or placehold.co images
 * - Banners with placehold.co images
 * - Dummy orders ORD-1001 .. ORD-1005
 * - Dummy users rahul@example.com, priya@example.com, amit@example.com
 * - Reviews linked to those deleted dummy products/users
 *
 * Leaves ALL real user-uploaded categories (Charger, Earbuds, Powerbank, Speaker, etc.),
 * real products, real customers, and real orders 100% untouched.
 *
 * Run on Lightsail:
 *   cd ~/Shibra/backend && node src/scripts/cleanup-dummy-data.js
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');

const Category = require('../models/Category');
const Brand = require('../models/Brand');
const Product = require('../models/Product');
const User = require('../models/User');
const Order = require('../models/Order');
const Banner = require('../models/Banner');
const Review = require('../models/Review');

const DUMMY_CATEGORY_SLUGS = ['smartphones', 'laptops', 'audio', 'wearables', 'accessories'];
const DUMMY_BRAND_SLUGS = ['apple', 'samsung', 'sony', 'dell', 'bose'];
const DUMMY_PRODUCT_SKUS = ['APL-IP15PM', 'SAM-S24U', 'SNY-XM5', 'DLL-XPS15', 'APL-AW9'];
const DUMMY_PRODUCT_SLUGS = ['iphone-15-pro-max', 'samsung-s24-ultra', 'sony-wh-1000xm5', 'dell-xps-15', 'apple-watch-s9'];
const DUMMY_ORDER_NUMBERS = ['ORD-1001', 'ORD-1002', 'ORD-1003', 'ORD-1004', 'ORD-1005'];
const DUMMY_USER_EMAILS = ['rahul@example.com', 'priya@example.com', 'amit@example.com'];

async function run() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not set in backend/.env');
  }

  await mongoose.connect(process.env.MONGODB_URI, { family: 4 });
  console.log('✅ Connected to MongoDB');

  // Find dummy IDs first so we can safely remove linked reviews
  const dummyProducts = await Product.find({
    $or: [
      { sku: { $in: DUMMY_PRODUCT_SKUS } },
      { slug: { $in: DUMMY_PRODUCT_SLUGS } },
      { images: { $elemMatch: { $regex: 'placehold\\.co' } } },
    ],
  }).select('_id name sku').lean();
  const dummyProductIds = dummyProducts.map((p) => p._id);

  const dummyUsers = await User.find({
    email: { $in: DUMMY_USER_EMAILS },
    role: { $ne: 'ADMIN' },
  }).select('_id email').lean();
  const dummyUserIds = dummyUsers.map((u) => u._id);

  const [reviewRes, orderRes, productRes, bannerRes, brandRes, categoryRes, userRes] =
    await Promise.all([
      Review.deleteMany({
        $or: [
          { product: { $in: dummyProductIds } },
          { user: { $in: dummyUserIds } },
        ],
      }),
      Order.deleteMany({ orderNumber: { $in: DUMMY_ORDER_NUMBERS } }),
      Product.deleteMany({ _id: { $in: dummyProductIds } }),
      Banner.deleteMany({ image: { $regex: 'placehold\\.co' } }),
      Brand.deleteMany({
        $or: [
          { slug: { $in: DUMMY_BRAND_SLUGS } },
          { image: { $regex: 'placehold\\.co' } },
        ],
      }),
      Category.deleteMany({
        $or: [
          { slug: { $in: DUMMY_CATEGORY_SLUGS }, image: { $regex: 'placehold\\.co' } },
          { image: { $regex: 'placehold\\.co' } },
        ],
      }),
      User.deleteMany({ _id: { $in: dummyUserIds } }),
    ]);

  console.log('🧹 Cleanup Summary (only dummy records removed):');
  console.log(`   - Dummy Categories removed: ${categoryRes.deletedCount}`);
  console.log(`   - Dummy Brands removed:     ${brandRes.deletedCount}`);
  console.log(`   - Dummy Products removed:   ${productRes.deletedCount}`);
  console.log(`   - Dummy Banners removed:    ${bannerRes.deletedCount}`);
  console.log(`   - Dummy Orders removed:     ${orderRes.deletedCount}`);
  console.log(`   - Dummy Customers removed:  ${userRes.deletedCount}`);
  console.log(`   - Dummy Reviews removed:    ${reviewRes.deletedCount}`);

  // Ensure the official Shibra Accessories hero banner exists if no active HOME_TOP banner remains
  const remainingHeroBanners = await Banner.countDocuments({
    placement: 'HOME_TOP',
    isActive: true,
  });

  if (remainingHeroBanners === 0) {
    await Banner.create({
      title: 'Shibra Accessories',
      description: 'Wholesale Mobile Accessories — Fast Delivery Across India',
      image: 'https://shibra-storefront.vercel.app/banners/shibra-hero-desktop.png',
      mobileImage: 'https://shibra-storefront.vercel.app/banners/shibra-hero-mobile.png',
      linkType: 'NONE',
      linkTarget: '',
      placement: 'HOME_TOP',
      sortOrder: 0,
      isActive: true,
    });
    console.log('🎨 Created official Shibra Accessories hero banner (desktop + mobile)!');
  } else {
    console.log(`ℹ️  Keeping ${remainingHeroBanners} existing active HOME_TOP banner(s).`);
  }

  await mongoose.disconnect();
  console.log('✅ Done! Restart pm2 to clear cache: pm2 restart shibra-api');
}

run().catch((err) => {
  console.error('❌ Cleanup failed:', err);
  process.exit(1);
});
