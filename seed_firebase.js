// seed_firebase.js
// Run with: node seed_firebase.js
// Requires: npm install firebase-admin

import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

// ─── CONFIG ──────────────────────────────────────────────────────────────────
// Option A: set env var  FIREBASE_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}'
// Option B: point GOOGLE_APPLICATION_CREDENTIALS to your downloaded JSON file
// Option C: paste the path to your service account JSON below
const SERVICE_ACCOUNT_PATH = "./serviceAccount.json"; // ← change if needed
// ─────────────────────────────────────────────────────────────────────────────

let credential;
try {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    credential = cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON));
  } else {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const serviceAccountData = readFileSync(path.join(__dirname, SERVICE_ACCOUNT_PATH), "utf8");
    credential = cert(JSON.parse(serviceAccountData));
  }
} catch (error) {
  console.error("\n❌ ERROR: Failed to parse Firebase Service Account JSON.");
  console.error("Please ensure the 'FIREBASE_SERVICE_ACCOUNT_JSON' environment variable is a full JSON object,");
  console.error("starting with '{' and ending with '}'.");
  console.error("\nIf you see a value like 'G-XXXXXX', that is likely a Measurement ID, not a Service Account.");
  console.error("\nTo fix this:");
  console.error("1. Go to Firebase Console > Project Settings > Service Accounts.");
  console.error("2. Click 'Generate new private key'.");
  console.error("3. Copy the ENTIRE content of the downloaded JSON file.");
  console.error("4. Set it as the 'FIREBASE_SERVICE_ACCOUNT_JSON' secret in AI Studio Settings.\n");
  process.exit(1);
}

initializeApp({ credential });

const db = getFirestore();

const products = JSON.parse(readFileSync("./bayt_salem_products.json", "utf8"));

async function seed() {
  const BATCH_SIZE = 499; // Firestore max batch is 500 ops
  console.log(`Seeding ${products.length} products to Firestore...`);

  for (let i = 0; i < products.length; i += BATCH_SIZE) {
    const batch = db.batch();
    const chunk = products.slice(i, i + BATCH_SIZE);

    chunk.forEach((product) => {
      const ref = db.collection("products").doc(product.id);
      batch.set(ref, {
        ...product,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    });

    await batch.commit();
    console.log(`  ✓ Batch ${Math.floor(i / BATCH_SIZE) + 1}: seeded ${chunk.length} products`);
  }

  // Also seed seller documents
  const sellers = [
    { id: "seller-001", nameAr: "دار العطور الإماراتية", nameEn: "Emirates Oud House", rating: 4.9, reviewCount: 312, isVerified: true, emirate: "Dubai" },
    { id: "seller-002", nameAr: "مزرعة النخيل الذهبية", nameEn: "Golden Palm Farm", rating: 4.8, reviewCount: 204, isVerified: true, emirate: "Al Ain" },
    { id: "seller-003", nameAr: "حرفيات الخليج", nameEn: "Gulf Artisans", rating: 4.7, reviewCount: 178, isVerified: true, emirate: "Sharjah" },
    { id: "seller-004", nameAr: "بيت الضيافة", nameEn: "House of Hospitality", rating: 4.6, reviewCount: 143, isVerified: false, emirate: "Abu Dhabi" },
    { id: "seller-005", nameAr: "مجوهرات الأصالة", nameEn: "Asala Jewelry", rating: 4.9, reviewCount: 421, isVerified: true, emirate: "Dubai" },
    { id: "seller-006", nameAr: "تراث الإمارات", nameEn: "UAE Heritage Co", rating: 4.5, reviewCount: 98, isVerified: false, emirate: "Fujairah" },
    { id: "seller-007", nameAr: "الشيف الإماراتي", nameEn: "Emirati Chef", rating: 4.8, reviewCount: 267, isVerified: true, emirate: "Ras Al Khaimah" },
    { id: "seller-008", nameAr: "فنون الخليج", nameEn: "Gulf Fine Arts", rating: 4.7, reviewCount: 189, isVerified: true, emirate: "Sharjah" },
    { id: "seller-009", nameAr: "عبايات النور", nameEn: "Abayas Al Noor", rating: 4.6, reviewCount: 334, isVerified: true, emirate: "Dubai" },
    { id: "seller-010", nameAr: "هدايا الفخر", nameEn: "Pride Gifts", rating: 4.4, reviewCount: 76, isVerified: false, emirate: "Ajman" },
  ];

  const sellerBatch = db.batch();
  sellers.forEach((seller) => {
    sellerBatch.set(db.collection("sellers").doc(seller.id), {
      ...seller,
      joinedDate: new Date(Date.now() - Math.random() * 3 * 365 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    });
  });
  await sellerBatch.commit();
  console.log(`  ✓ Seeded ${sellers.length} sellers`);

  console.log("\nDone! Your Firebase Firestore now has:");
  console.log(`  • ${products.length} products across 10 categories`);
  console.log(`  • ${sellers.length} seller profiles`);
  console.log("\nNext steps:");
  console.log("  1. Open Firebase Console > Firestore > products to verify");
  console.log("  2. Add security rules: only authenticated users can write");
  console.log("  3. Create Firestore indexes for category + price + rating queries");
}

seed().catch(console.error);
