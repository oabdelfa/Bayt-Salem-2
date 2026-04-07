import { Product, Seller, Collection, ArtisanStory } from '../types';

// Production Image Assets (Cloudinary-style stable URLs)
const CLOUDINARY_BASE = 'https://res.cloudinary.com/baytsalem/image/upload/v1711560000/assets';

export const categoryFallbackImages: Record<string, string> = {
  'dates-sweets': `${CLOUDINARY_BASE}/categories/dates_fallback.jpg`,
  'perfumes-bukhoor': `${CLOUDINARY_BASE}/categories/perfumes_fallback.jpg`,
  'spices-blends': `${CLOUDINARY_BASE}/categories/spices_fallback.jpg`,
  'hospitality-serving': `${CLOUDINARY_BASE}/categories/hospitality_fallback.jpg`,
  'home-decor': `${CLOUDINARY_BASE}/categories/decor_fallback.jpg`,
  'fashion-accessories': `${CLOUDINARY_BASE}/categories/fashion_fallback.jpg`,
  'handcrafted-art': `${CLOUDINARY_BASE}/categories/crafts_fallback.jpg`,
  'jewelry': `${CLOUDINARY_BASE}/categories/jewelry_fallback.jpg`,
  'prayer-mats': `${CLOUDINARY_BASE}/categories/prayer_mats_fallback.jpg`,
  'gifts': `${CLOUDINARY_BASE}/categories/gifts_fallback.jpg`
};

export const sellers: Seller[] = [
  {
    id: 's1',
    nameAr: 'دار السيف للعطور',
    nameEn: 'Dar Al Saif Perfumes',
    logo: `${CLOUDINARY_BASE}/sellers/dar_al_saif_logo.jpg`,
    descriptionAr: 'أفخر أنواع العطور الإماراتية والعود الملكي المستخلص من أجود المكونات الطبيعية.',
    descriptionEn: 'The finest Emirati perfumes and royal oud extracted from the best natural ingredients.',
    rating: 4.9,
    reviewCount: 1240,
    isVerified: true,
    emirate: 'دبي',
    joinedDate: '2020-01-15',
    specialtyAr: 'عطور وعود',
    specialtyEn: 'Perfumes & Oud'
  },
  {
    id: 's2',
    nameAr: 'نخيل الشرق للتمور',
    nameEn: 'Nakheel Al Sharq Dates',
    logo: `${CLOUDINARY_BASE}/sellers/nakheel_al_sharq_logo.jpg`,
    descriptionAr: 'تمور إماراتية فاخرة محشوة بأجود أنواع المكسرات والحلويات التقليدية.',
    descriptionEn: 'Premium Emirati dates stuffed with the finest nuts and traditional sweets.',
    rating: 4.8,
    reviewCount: 850,
    isVerified: true,
    emirate: 'العين',
    joinedDate: '2019-11-20',
    specialtyAr: 'تمور وحلويات',
    specialtyEn: 'Dates & Sweets'
  },
  {
    id: 's3',
    nameAr: 'مجلس الضيافة',
    nameEn: 'Majlis Al Diyafa',
    logo: `${CLOUDINARY_BASE}/sellers/majlis_al_diyafa_logo.jpg`,
    descriptionAr: 'كل ما تحتاجه لضيافة إماراتية أصيلة من دلال وفناجين وأطقم تقديم فاخرة.',
    descriptionEn: 'Everything you need for authentic Emirati hospitality from dallahs, cups, and luxury serving sets.',
    rating: 4.7,
    reviewCount: 620,
    isVerified: true,
    emirate: 'أبوظبي',
    joinedDate: '2021-03-10',
    specialtyAr: 'أدوات ضيافة',
    specialtyEn: 'Hospitality Tools'
  },
  {
    id: 's4',
    nameAr: 'لمسة تراث',
    nameEn: 'Heritage Touch',
    logo: `${CLOUDINARY_BASE}/sellers/heritage_touch_logo.jpg`,
    descriptionAr: 'مشغولات يدوية وتراثية تعكس عبق الماضي بلمسة عصرية.',
    descriptionEn: 'Handmade and heritage crafts reflecting the scent of the past with a modern touch.',
    rating: 4.9,
    reviewCount: 430,
    isVerified: true,
    emirate: 'الشارقة',
    joinedDate: '2018-05-22',
    specialtyAr: 'مشغولات يدوية',
    specialtyEn: 'Handicrafts'
  },
  {
    id: 's5',
    nameAr: 'ركن البخور',
    nameEn: 'Bukhoor Corner',
    logo: `${CLOUDINARY_BASE}/sellers/bukhoor_corner_logo.jpg`,
    descriptionAr: 'خلطات بخور سرية متوارثة عبر الأجيال لتعطير منزلك بأرقى الروائح.',
    descriptionEn: 'Secret bukhoor blends passed down through generations to scent your home with the finest aromas.',
    rating: 4.8,
    reviewCount: 910,
    isVerified: true,
    emirate: 'رأس الخيمة',
    joinedDate: '2020-08-14',
    specialtyAr: 'بخور وعطور منزلية',
    specialtyEn: 'Bukhoor & Home Fragrance'
  }
];

export const collections: Collection[] = [
  {
    id: 'c1',
    titleAr: 'مجموعة رمضان المبارك',
    titleEn: 'Ramadan Kareem Collection',
    descriptionAr: 'استعد للشهر الفضيل مع تشكيلتنا المختارة من التمور والبخور وأدوات الضيافة.',
    descriptionEn: 'Prepare for the holy month with our curated selection of dates, bukhoor, and hospitality items.',
    image: `${CLOUDINARY_BASE}/banners/ramadan_collection.jpg`,
    tagAr: 'موسمي',
    tagEn: 'Seasonal'
  },
  {
    id: 'c2',
    titleAr: 'هدايا الشركات الفاخرة',
    titleEn: 'Luxury Corporate Gifts',
    descriptionAr: 'هدايا تعكس تقديركم لشركائكم بلمسة تراثية إماراتية راقية.',
    descriptionEn: 'Gifts that reflect your appreciation for your partners with a refined Emirati heritage touch.',
    image: `${CLOUDINARY_BASE}/banners/corporate_gifts.jpg`,
    tagAr: 'للشركات',
    tagEn: 'Corporate'
  }
];

export const artisanStories: ArtisanStory[] = [
  {
    id: 'as1',
    nameAr: 'الوالدة مريم',
    nameEn: 'Umm Maryam',
    titleAr: 'حكاية سعف النخيل',
    titleEn: 'The Story of Palm Fronds',
    contentAr: 'تعلمت مريم فن الخوص منذ صغرها، واليوم تحافظ على هذا التراث من خلال تعليم الأجيال القادمة.',
    contentEn: 'Maryam learned the art of Khoos since her childhood, and today she preserves this heritage by teaching future generations.',
    image: `${CLOUDINARY_BASE}/stories/umm_maryam.jpg`,
    locationAr: 'رأس الخيمة',
    locationEn: 'Ras Al Khaimah'
  },
  {
    id: 'as2',
    nameAr: 'سالم الفخار',
    nameEn: 'Salem the Potter',
    titleAr: 'من طين الأرض نصنع الجمال',
    titleEn: 'From Earth\'s Clay We Create Beauty',
    contentAr: 'سالم يحول الطين إلى قطع فنية تحكي قصصاً عن الأرض والإنسان في الإمارات.',
    contentEn: 'Salem transforms clay into artistic pieces that tell stories about the land and people in the UAE.',
    image: `${CLOUDINARY_BASE}/stories/salem_potter.jpg`,
    locationAr: 'الشارقة',
    locationEn: 'Sharjah'
  }
];

export const dummyProducts: Product[] = [];
