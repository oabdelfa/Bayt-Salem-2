/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as React from 'react';
import { useState, useMemo, Fragment, useRef, useEffect, Component } from 'react';
import { 
  Search, 
  ShoppingCart, 
  User as UserIcon, 
  Globe, 
  Menu, 
  X, 
  Star, 
  Plus, 
  Trash2, 
  Edit, 
  ChevronRight, 
  Mail,
  Instagram,
  Twitter,
  Facebook,
  Bird,
  Info,
  Heart,
  Sparkles,
  Home,
  Gift,
  Utensils,
  Shirt,
  Diamond,
  Soup,
  Cookie,
  Leaf,
  Palette,
  MoreHorizontal,
  CheckCircle2,
  Gamepad2,
  Flower2,
  BookOpen,
  Filter,
  ArrowUpDown,
  ChevronLeft,
  ChevronDown,
  Truck,
  ShieldCheck,
  RotateCcw,
  Store,
  MapPin,
  Package,
  Shield,
  AlertCircle,
  Bell,
  LogOut,
  Settings,
  CreditCard,
  Briefcase,
  Users,
  LayoutGrid,
  History,
  TrendingUp,
  Award,
  Clock,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { sellers as dummySellers, collections, artisanStories } from './data/products';
import fallbackProducts from '../bayt_salem_products.json';
import { Product, Language, Category, View, Seller, Collection, ArtisanStory, User } from './types';
import { AuthView } from './components/AuthView';
import { AccountView } from './components/AccountView';
import { firestore } from './utils/firebase/client';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { auth } from './utils/firebase/client';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: any, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

class ErrorBoundary extends React.Component<any, any> {
  constructor(props: any) {
    super(props);
    (this as any).state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if ((this as any).state.hasError) {
      let errorMessage = "Something went wrong.";
      try {
        const parsed = JSON.parse((this as any).state.error.message);
        if (parsed.error && parsed.error.includes("insufficient permissions")) {
          errorMessage = "You don't have permission to access this data. Please make sure you are logged in with the correct account.";
        }
      } catch (e) {
        // Not a JSON error
      }
      return (
        <div className="min-h-screen flex items-center justify-center bg-brand-cream p-4">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} />
            </div>
            <h2 className="text-2xl font-bold text-brand-dark mb-2">Oops!</h2>
            <p className="text-gray-600 mb-6">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="bg-brand-gold text-white px-6 py-2 rounded-lg hover:bg-brand-gold/90 transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}

const getFirebaseStorageUrl = (path: string, productId?: string) => {
  if (!path) return '';
  
  // If it's already a full URL, return it as is
  if (path.startsWith('http')) {
    return path;
  }

  const bucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET;
  if (!bucket) return '';

  // URL encode the path for Firebase Storage
  const encodedPath = encodeURIComponent(path);
  return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodedPath}?alt=media`;
};

const categories: Category[] = [
  { id: 'dates-sweets', nameAr: 'تمور وحلويات', nameEn: 'Dates & Sweets', icon: <Cookie size={24} />, fallbackImage: `categories/dates_fallback.jpg`, subcategories: [] },
  { id: 'perfumes-bukhoor', nameAr: 'عطور وبخور', nameEn: 'Arabic Perfumes & Bukhoor', icon: <Sparkles size={24} />, fallbackImage: `categories/perfumes_fallback.jpg`, subcategories: [] },
  { id: 'spices-blends', nameAr: 'بهارات وخلطات', nameEn: 'Spices & Blends', icon: <Leaf size={24} />, fallbackImage: `categories/spices_fallback.jpg`, subcategories: [] },
  { id: 'hospitality-serving', nameAr: 'ضيافة وتقديم', nameEn: 'Hospitality & Serving', icon: <Utensils size={24} />, fallbackImage: `categories/hospitality_fallback.jpg`, subcategories: [] },
  { id: 'home-decor', nameAr: 'ديكور منزلي', nameEn: 'Home Décor', icon: <Home size={24} />, fallbackImage: `categories/decor_fallback.jpg`, subcategories: [] },
  { id: 'fashion-accessories', nameAr: 'أزياء وإكسسوارات', nameEn: 'Fashion & Accessories', icon: <Shirt size={24} />, fallbackImage: `categories/fashion_fallback.jpg`, subcategories: [] },
  { id: 'handcrafted-art', nameAr: 'فنون يدوية', nameEn: 'Handcrafted Art', icon: <Palette size={24} />, fallbackImage: `categories/crafts_fallback.jpg`, subcategories: [] },
  { id: 'jewelry', nameAr: 'مجوهرات', nameEn: 'Jewelry', icon: <Diamond size={24} />, fallbackImage: `categories/jewelry_fallback.jpg`, subcategories: [] },
  { id: 'corporate-gifting', nameAr: 'هدايا شركات', nameEn: 'Corporate Gifting', icon: <Briefcase size={24} />, fallbackImage: `categories/gifts_fallback.jpg`, subcategories: [] },
  { id: 'ramadan-eid', nameAr: 'رمضان والعيد', nameEn: 'Ramadan & Eid', icon: <Sparkles size={24} />, fallbackImage: `categories/ramadan_fallback.jpg`, subcategories: [] },
];

const AdSensePlaceholder = ({ className = "", type = "horizontal" }: { className?: string, type?: 'horizontal' | 'vertical' | 'square' }) => {
  const isHorizontal = type === 'horizontal';
  const isVertical = type === 'vertical';
  
  return (
    <div className={`max-w-7xl mx-auto px-4 ${className}`}>
      <div className={`bg-white border border-gray-100 shadow-sm overflow-hidden rounded-2xl flex ${isHorizontal ? 'h-32 flex-row' : isVertical ? 'w-64 h-96 flex-col' : 'w-full aspect-square flex-col'}`}>
        <div className={`${isHorizontal ? 'w-48 h-full' : 'w-full h-1/2'} bg-brand-cream flex items-center justify-center relative group`}>
          <img 
            src={getFirebaseStorageUrl('assets/ads/promo_banner.jpg')} 
            alt="Ad" 
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
            referrerPolicy="no-referrer"
          />
          <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-sm text-white text-[8px] px-1.5 py-0.5 rounded font-bold uppercase tracking-tighter">
            Ad
          </div>
        </div>
        <div className="flex-1 p-4 flex flex-col justify-center">
          <div className="text-[10px] font-bold text-brand-green uppercase tracking-widest mb-1">Sponsored</div>
          <h4 className="text-sm font-bold text-brand-black mb-1 line-clamp-1">Experience the Best Emirati Heritage</h4>
          <p className="text-[10px] text-gray-500 line-clamp-2 mb-2 font-medium">Discover authentic products crafted with love by local families. Quality you can trust.</p>
          <button className="text-[10px] font-bold text-white bg-brand-black px-3 py-1.5 rounded-lg self-start hover:bg-brand-green transition-colors">
            Learn More
          </button>
        </div>
      </div>
    </div>
  );
};

interface ProductCardProps {
  product: Product;
  t: (ar: string, en: string) => string;
  lang: Language;
  openProduct: (p: Product) => void;
  addToCart: (p: Product) => void;
  toggleWishlist: (id: string) => void;
  isWishlisted: boolean;
}

const ProductImage: React.FC<{ 
  product: Product, 
  className?: string, 
  priority?: 'high' | 'low' 
}> = ({ product, className = "", priority = 'low' }) => {
  const [imgSrc, setImgSrc] = useState<string>('');
  const [errorCount, setErrorCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fallbackSources = useMemo(() => {
    const sources = [
      getFirebaseStorageUrl(product.image, product.id),
      getFirebaseStorageUrl(product.fallbackImage || '', product.id),
    ];
    
    if (product.gallery && product.gallery.length > 0) {
      sources.push(getFirebaseStorageUrl(product.gallery[0], product.id));
    }
    
    const categoryFallback = categories.find(c => c.id === product.category)?.fallbackImage;
    if (categoryFallback) {
      sources.push(getFirebaseStorageUrl(categoryFallback));
    }
    
    return sources.filter(s => s !== '');
  }, [product]);

  useEffect(() => {
    setImgSrc(fallbackSources[0] || '');
    setErrorCount(0);
    setIsLoading(true);
  }, [fallbackSources]);

  const handleImageError = () => {
    const nextIndex = errorCount + 1;
    if (nextIndex < fallbackSources.length) {
      setImgSrc(fallbackSources[nextIndex]);
      setErrorCount(nextIndex);
    } else {
      // Final fallback if everything fails
      setImgSrc('https://picsum.photos/seed/baytsalem/800/1000');
    }
  };

  return (
    <div className={`relative overflow-hidden bg-gray-100 ${className}`}>
      {isLoading && (
        <div className="absolute inset-0 bg-gradient-to-r from-gray-100 via-gray-200 to-gray-100 animate-pulse" />
      )}
      <img 
        src={imgSrc} 
        alt={product.nameEn} 
        className={`w-full h-full object-cover transition-opacity duration-500 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
        referrerPolicy="no-referrer"
        onError={handleImageError}
        onLoad={() => setIsLoading(false)}
        loading={priority === 'high' ? 'eager' : 'lazy'}
      />
    </div>
  );
};

const ProductCard: React.FC<ProductCardProps> = ({ 
  product, 
  t, 
  lang, 
  openProduct, 
  addToCart, 
  toggleWishlist, 
  isWishlisted 
}) => {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -12 }}
      className="bg-white rounded-[2.5rem] overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 group border border-gray-100 flex flex-col h-full relative"
    >
      {/* Image Container */}
      <div className="relative aspect-[4/5] overflow-hidden cursor-pointer" onClick={() => openProduct(product)}>
        <ProductImage 
          product={product}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
        />
        
        {/* Badges Overlay */}
        <div className={`absolute top-5 ${lang === 'ar' ? 'right-5' : 'left-5'} flex flex-col gap-2 z-10`}>
          {product.badges.map((badge, idx) => (
            <div key={idx} className="bg-white/90 backdrop-blur-md text-brand-green px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm">
              {badge}
            </div>
          ))}
          {product.isHandmade && (
            <div className="bg-brand-gold/90 backdrop-blur-md text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm flex items-center gap-1.5">
              <Palette size={12} />
              {t('عمل يدوي', 'Handmade')}
            </div>
          )}
        </div>

        {/* Wishlist Button */}
        <button 
          onClick={(e) => { e.stopPropagation(); toggleWishlist(product.id); }}
          className={`absolute top-5 ${lang === 'ar' ? 'left-5' : 'right-5'} p-3 rounded-full backdrop-blur-md transition-all duration-300 shadow-lg z-10 ${
            isWishlisted ? 'bg-red-500 text-white' : 'bg-white/80 text-gray-400 hover:text-red-500 hover:bg-white'
          }`}
        >
          <Heart size={20} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        {/* Quick View Overlay */}
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <button 
            className="bg-white text-brand-black px-6 py-2.5 rounded-full text-sm font-black shadow-xl transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300"
            onClick={() => openProduct(product)}
          >
            {t('عرض التفاصيل', 'View Details')}
          </button>
        </div>
      </div>
      
      {/* Content Container */}
      <div className="p-6 md:p-8 flex flex-col flex-grow relative z-10 bg-white">
        {/* Seller Info */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-1.5 group/seller cursor-pointer">
            <span className="text-[10px] font-black text-gray-400 group-hover/seller:text-brand-green transition-colors truncate max-w-[120px] uppercase tracking-widest">
              {t(product.vendorName, product.vendorName)}
            </span>
            {product.isVerifiedSeller && (
              <CheckCircle2 size={12} className="text-blue-500 shrink-0" />
            )}
          </div>
          <div className="flex items-center gap-1 bg-gray-50 px-2.5 py-1 rounded-full">
            <Star size={10} className="text-yellow-400 fill-current" />
            <span className="text-[10px] font-black text-brand-black">{product.rating.toFixed(1)}</span>
          </div>
        </div>
        
        {/* Product Title */}
        <h3 
          className="text-base md:text-lg font-black text-brand-black mb-3 line-clamp-2 cursor-pointer hover:text-brand-green transition-colors min-h-[48px] leading-tight tracking-tight"
          onClick={() => openProduct(product)}
        >
          {t(product.nameAr, product.nameEn)}
        </h3>
        
        {/* Price & Action */}
        <div className="mt-auto pt-5 border-t border-gray-50 flex items-center justify-between gap-4">
          <div className="flex flex-col">
            {product.oldPrice && (
              <span className="text-[10px] text-gray-400 line-through font-bold mb-0.5">
                {product.oldPrice.toFixed(2)} {t('د.إ', 'AED')}
              </span>
            )}
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black text-brand-black leading-none">
                {product.price.toFixed(2)}
              </span>
              <span className="text-[10px] font-black text-brand-black uppercase">{t('د.إ', 'AED')}</span>
            </div>
          </div>
          
          <button 
            onClick={() => addToCart(product)}
            className="h-12 w-12 bg-brand-black text-white rounded-2xl hover:bg-brand-green transition-all shadow-lg active:scale-95 flex items-center justify-center group/btn"
            aria-label="Add to cart"
          >
            <Plus size={24} className="group-hover/btn:rotate-90 transition-transform duration-300" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

interface SectionHeaderProps {
  title: string;
  subtitle: string;
  onViewAll?: () => void;
  t: (ar: string, en: string) => string;
  lang: Language;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ 
  title, 
  subtitle, 
  onViewAll, 
  t, 
  lang 
}) => (
  <div className="flex justify-between items-end mb-10">
    <div>
      <h2 className="text-2xl md:text-3xl font-black text-brand-black mb-2 tracking-tight">
        {title}
      </h2>
      <p className="text-gray-500 font-medium text-sm md:text-base">{subtitle}</p>
    </div>
    {onViewAll && (
      <button 
        onClick={onViewAll}
        className="text-brand-green font-bold flex items-center hover:gap-2 transition-all text-sm md:text-base group"
      >
        {t('عرض الكل', 'View All')} 
        <ChevronRight size={20} className={`${lang === 'ar' ? 'rotate-180' : ''} transition-transform group-hover:translate-x-1`} />
      </button>
    )}
  </div>
);

interface CategoryCardProps {
  category: Category;
  isSelected: boolean;
  onClick: () => void;
  t: (ar: string, en: string) => string;
}

const CategoryCard: React.FC<CategoryCardProps> = ({ 
  category, 
  isSelected, 
  onClick, 
  t 
}) => (
  <motion.div
    whileHover={{ y: -8 }}
    onClick={onClick}
    className="flex flex-col items-center cursor-pointer min-w-[120px] md:min-w-[140px] group"
  >
    <div className={`w-24 h-24 md:w-28 md:h-28 rounded-[2rem] flex items-center justify-center transition-all duration-500 mb-4 border-2 relative overflow-hidden ${
      isSelected 
        ? 'bg-brand-green text-white border-brand-green shadow-2xl scale-110 rotate-3' 
        : 'bg-brand-cream/30 text-brand-green border-transparent group-hover:bg-white group-hover:border-brand-green group-hover:shadow-xl group-hover:-rotate-3'
    }`}>
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-current to-transparent" />
      </div>
      
      <div className="scale-125 md:scale-150 relative z-10 transition-transform duration-500 group-hover:scale-110">
        {category.icon}
      </div>
    </div>
    <span className={`text-sm md:text-base font-black text-center transition-colors px-2 tracking-tight ${
      isSelected ? 'text-brand-green' : 'text-brand-black'
    }`}>
      {t(category.nameAr, category.nameEn)}
    </span>
  </motion.div>
);

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch (err) {
        console.error('Auth check failed', err);
      } finally {
        setAuthLoading(false);
      }
    };
    fetchUser();

    const params = new URLSearchParams(window.location.search);
    const error = params.get('error');
    if (error) {
      setView('auth');
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch Products
        let productsSnapshot;
        try {
          productsSnapshot = await getDocs(query(collection(firestore, 'products'), orderBy('id')));
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, 'products');
        }
        
        const productsData = productsSnapshot.docs.map(doc => ({ ...doc.data() } as Product));
        if (productsData.length > 0) {
          setProducts(productsData);
        }

        // Fetch Sellers
        let sellersSnapshot;
        try {
          sellersSnapshot = await getDocs(collection(firestore, 'sellers'));
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, 'sellers');
        }
        
        const sellersData = sellersSnapshot.docs.map(doc => ({ ...doc.data() } as Seller));
        if (sellersData.length > 0) {
          setSellers(sellersData);
        }
      } catch (err) {
        console.error('Error fetching data from Firestore:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      setView('home');
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  const [view, setView] = useState<View>('home');
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [cart, setCart] = useState<Product[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>(fallbackProducts as Product[]);
  const [sellers, setSellers] = useState<Seller[]>(dummySellers);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSeller, setSelectedSeller] = useState<Seller | null>(null);
  const [sortBy, setSortBy] = useState<'newest' | 'price-low' | 'price-high' | 'rating'>('newest');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 2000]);
  const [currentPage, setCurrentPage] = useState(1);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const itemsPerPage = 12;

  const productsRef = useRef<HTMLDivElement>(null);

  const t = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  const scrollToProducts = () => {
    productsRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const allFilteredProducts = useMemo(() => {
    let result = products.filter(p => {
      const matchesSearch = (p.nameAr + p.nameEn + p.vendorName).toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory ? p.category === selectedCategory : true;
      const matchesPrice = p.price >= priceRange[0] && p.price <= priceRange[1];
      return matchesSearch && matchesCategory && matchesPrice;
    });

    if (sortBy === 'price-low') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-high') {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'newest') {
      result.sort((a, b) => b.id.localeCompare(a.id));
    }

    return result;
  }, [products, searchQuery, selectedCategory, sortBy, priceRange]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return allFilteredProducts.slice(start, start + itemsPerPage);
  }, [allFilteredProducts, currentPage]);

  const totalPages = Math.ceil(allFilteredProducts.length / itemsPerPage);

  const bestSellers = useMemo(() => products.filter(p => p.badges.includes('الأكثر مبيعاً') || p.badges.includes('Bestseller')).slice(0, 8), [products]);
  const newArrivals = useMemo(() => products.filter(p => p.badges.includes('جديد') || p.badges.includes('New')).slice(0, 8), [products]);
  const trendingProducts = useMemo(() => products.slice(10, 18), [products]);

  const toggleLang = () => setLang(prev => (prev === 'ar' ? 'en' : 'ar'));

  const addToCart = (product: Product) => {
    setCart([...cart, product]);
  };

  const toggleWishlist = (productId: string) => {
    setWishlist(prev => prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]);
  };

  const openProduct = (product: Product) => {
    setSelectedProduct(product);
    setView('product');
    window.scrollTo(0, 0);
  };

  const openSeller = (sellerId: string) => {
    const seller = sellers.find(s => s.id === sellerId);
    if (seller) {
      setSelectedSeller(seller);
      setView('seller');
      window.scrollTo(0, 0);
    }
  };

  const deleteProduct = (id: string) => {
    if (window.confirm(t('هل أنت متأكد من حذف هذا المنتج؟', 'Are you sure you want to delete this product?'))) {
      setProducts(products.filter(p => p.id !== id));
    }
  };

  return (
    <ErrorBoundary>
      <div className={`min-h-screen flex flex-col ${lang === 'ar' ? 'rtl' : 'ltr'} font-sans`} lang={lang}>
      {/* Top Bar */}
      <div className="bg-brand-black text-white py-2 text-[11px] font-bold border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <div className="flex gap-6 items-center">
            <div className="flex items-center gap-2">
              <span className="text-lg">🇦🇪</span>
              <span>{t('التوصيل إلى الإمارات', 'Deliver to UAE')}</span>
            </div>
            <div className="h-3 w-[1px] bg-white/20 hidden sm:block"></div>
            <button onClick={() => setView('auth')} className="hover:text-brand-gold transition-colors hidden sm:block">{t('بيع على بيت سالم', 'Sell on Bayt Salem')}</button>
            <div className="h-3 w-[1px] bg-white/20 hidden sm:block"></div>
            <button onClick={() => setView('help')} className="hover:text-brand-gold transition-colors hidden sm:block">{t('مركز المساعدة', 'Help Center')}</button>
          </div>
          <div className="flex items-center gap-6">
            <button className="hover:text-brand-gold transition-colors">{t('تتبع الطلب', 'Track Order')}</button>
            <button 
              onClick={toggleLang}
              className="flex items-center gap-2 hover:text-brand-gold transition-all uppercase tracking-widest"
            >
              <Globe size={12} />
              {lang === 'ar' ? 'English' : 'العربية'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="bg-white sticky top-0 z-50 shadow-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-24 gap-8">
            {/* Logo */}
            <div className="flex items-center cursor-pointer group" onClick={() => { setView('home'); setSelectedCategory(null); }}>
              <div className="w-14 h-14 bg-brand-green rounded-2xl flex items-center justify-center text-brand-gold shadow-lg group-hover:scale-105 transition-transform duration-300">
                <Bird size={32} />
              </div>
              <div className="flex flex-col items-start ml-4 mr-4">
                <span className="text-2xl font-black text-brand-black leading-none tracking-tight">{t('بيت سالم', 'Bayt Salem')}</span>
                <span className="text-[9px] font-black text-brand-gold tracking-[0.2em] mt-1 uppercase">{t('سوق إماراتي أصيل', 'Authentic Emirati Market')}</span>
              </div>
            </div>

            {/* Search */}
            <div className="hidden lg:flex flex-1 max-w-2xl relative group">
              <input
                type="text"
                placeholder={t('ابحث عن عود، تمور، هدايا تراثية...', 'Search for oud, dates, heritage gifts...')}
                className={`w-full bg-brand-cream/30 border-2 border-transparent rounded-2xl py-3.5 px-6 ${lang === 'ar' ? 'pr-14 pl-6' : 'pl-14 pr-6'} focus:outline-none focus:border-brand-gold focus:bg-white transition-all text-sm font-medium shadow-inner`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setView('listings')}
              />
              <Search className={`absolute ${lang === 'ar' ? 'right-5' : 'left-5'} top-1/2 -translate-y-1/2 text-brand-green/40 group-focus-within:text-brand-gold transition-colors`} size={20} />
              <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                {/* Search suggestions could go here */}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 sm:gap-6">
              <button 
                onClick={() => setView(user ? 'account' : 'auth')}
                className="flex flex-col items-center gap-1 text-brand-black hover:text-brand-gold transition-colors group"
              >
                <div className="p-2 rounded-xl group-hover:bg-brand-cream transition-colors overflow-hidden">
                  {user?.profile_photo ? (
                    <img src={user.profile_photo} alt={user.full_name} className="w-5.5 h-5.5 rounded-full object-cover" />
                  ) : (
                    <UserIcon size={22} />
                  )}
                </div>
                <span className="text-[10px] font-bold uppercase tracking-tighter hidden sm:block">
                  {user ? user.full_name.split(' ')[0] : t('حسابي', 'Account')}
                </span>
              </button>
              <button 
                onClick={() => setView('wishlist')}
                className="flex flex-col items-center gap-1 text-brand-black hover:text-brand-gold transition-colors group relative"
              >
                <div className="p-2 rounded-xl group-hover:bg-brand-cream transition-colors">
                  <Heart size={22} />
                </div>
                {wishlist.length > 0 && (
                  <span className="absolute top-1 right-1 bg-brand-gold text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border-2 border-white">
                    {wishlist.length}
                  </span>
                )}
                <span className="text-[10px] font-bold uppercase tracking-tighter hidden sm:block">{t('المفضلة', 'Wishlist')}</span>
              </button>
              <button 
                onClick={() => setView('cart')}
                className="flex flex-col items-center gap-1 text-brand-black hover:text-brand-gold transition-colors group relative"
              >
                <div className="p-2 rounded-xl group-hover:bg-brand-cream transition-colors">
                  <ShoppingCart size={22} />
                </div>
                {cart.length > 0 && (
                  <span className="absolute top-1 right-1 bg-uae-red text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border-2 border-white">
                    {cart.length}
                  </span>
                )}
                <span className="text-[10px] font-bold uppercase tracking-tighter hidden sm:block">{t('السلة', 'Cart')}</span>
              </button>
              <button className="lg:hidden p-2 text-brand-black" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>

          {/* Mega Menu / Sub Nav */}
          <nav className="hidden lg:flex items-center justify-center py-2 border-t border-gray-50 overflow-x-auto no-scrollbar">
            <div className="flex gap-8 whitespace-nowrap">
              {categories.slice(0, 10).map(cat => (
                <button 
                  key={cat.id}
                  onClick={() => { setSelectedCategory(cat.id); setView('listings'); setCurrentPage(1); }}
                  className={`text-[11px] font-black uppercase tracking-widest py-2 border-b-2 transition-all ${
                    selectedCategory === cat.id ? 'border-brand-gold text-brand-gold' : 'border-transparent text-brand-black/60 hover:text-brand-gold'
                  }`}
                >
                  {t(cat.nameAr, cat.nameEn)}
                </button>
              ))}
              <div className="h-4 w-[1px] bg-gray-200 self-center"></div>
              <button onClick={() => setView('listings')} className="text-[11px] font-black uppercase tracking-widest py-2 text-uae-red hover:opacity-80 transition-all">{t('تنزيلات', 'Sale')}</button>
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-white border-b border-gray-100 overflow-hidden"
          >
            <div className="p-4 space-y-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder={t('ابحث...', 'Search...')}
                  className="w-full bg-brand-cream/50 border border-gray-200 rounded-xl py-3 px-10 text-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {categories.map(cat => (
                  <button 
                    key={cat.id}
                    onClick={() => { setSelectedCategory(cat.id); setView('listings'); setIsMenuOpen(false); }}
                    className="text-xs font-bold text-brand-black p-3 bg-brand-cream/30 rounded-xl text-right"
                  >
                    {t(cat.nameAr, cat.nameEn)}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-grow">
        {view === 'auth' ? (
          <AuthView 
            lang={lang} 
            t={t} 
            onLoginSuccess={(u) => { setUser(u); setView('home'); }} 
            onBack={() => setView('home')} 
          />
        ) : view === 'account' && user ? (
          <AccountView 
            user={user} 
            lang={lang} 
            t={t} 
            onLogout={handleLogout} 
            setView={setView} 
          />
        ) : (
          <>
            {view === 'home' ? (
              <>
                {/* Hero Section */}
                <section className="relative h-[600px] md:h-[700px] overflow-hidden">
                  <div className="absolute inset-0">
                    <img 
                      src={getFirebaseStorageUrl('assets/hero/hero_banner.jpg')} 
                      alt="Hero" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-transparent" />
                  </div>
                  
                  <div className="relative h-full max-w-7xl mx-auto px-4 flex flex-col justify-center items-start text-white">
                    <motion.div
                      initial={{ opacity: 0, x: -50 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.8 }}
                      className="max-w-2xl"
                    >
                      <div className="flex items-center gap-2 mb-6">
                        <span className="h-px w-12 bg-brand-gold" />
                        <span className="text-brand-gold font-bold tracking-[0.2em] uppercase text-sm">
                          {t('بوابة التراث الإماراتي', 'Emirati Heritage Gateway')}
                        </span>
                      </div>
                      <h1 className="text-5xl md:text-7xl font-black mb-6 leading-[1.1] tracking-tight">
                        {t('بيت سالم: حيث تلتقي الأصالة بالفخامة', 'Bayt Salem: Where Authenticity Meets Luxury')}
                      </h1>
                      <p className="text-lg md:text-xl text-gray-200 mb-10 leading-relaxed font-medium max-w-xl">
                        {t('اكتشف تشكيلة فريدة من المنتجات الإماراتية الأصيلة، المختارة بعناية من أفضل الحرفيين والأسر المنتجة في الإمارات.', 'Discover a unique collection of authentic Emirati products, carefully selected from the best artisans and productive families in the UAE.')}
                      </p>
                      <div className="flex flex-wrap gap-4">
                        <button 
                          onClick={() => setView('shop')}
                          className="bg-brand-gold hover:bg-white text-brand-black px-10 py-4 rounded-full font-black text-lg transition-all shadow-xl hover:scale-105 active:scale-95"
                        >
                          {t('تسوق الآن', 'Shop Now')}
                        </button>
                        <button 
                          className="bg-white/10 backdrop-blur-md hover:bg-white/20 text-white border border-white/30 px-10 py-4 rounded-full font-black text-lg transition-all"
                        >
                          {t('قصص الحرفيين', 'Artisan Stories')}
                        </button>
                      </div>
                    </motion.div>
                  </div>

                  {/* Hero Stats */}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent pt-20 pb-10">
                    <div className="max-w-7xl mx-auto px-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                        {[
                          { label: t('حرفي محلي', 'Local Artisans'), value: '500+' },
                          { label: t('منتج أصيل', 'Authentic Products'), value: '2,000+' },
                          { label: t('توصيل سريع', 'Fast Delivery'), value: '24h' },
                          { label: t('ضمان الجودة', 'Quality Assured'), value: '100%' },
                        ].map((stat, idx) => (
                          <div key={idx} className="text-center md:text-right">
                            <div className="text-2xl md:text-3xl font-black text-brand-gold mb-1">{stat.value}</div>
                            <div className="text-xs md:text-sm text-gray-300 font-bold uppercase tracking-widest">{stat.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Trust Bar */}
                <div className="bg-brand-cream/30 border-y border-brand-cream py-6">
                  <div className="max-w-7xl mx-auto px-4">
                    <div className="flex flex-wrap justify-center md:justify-between gap-8 items-center opacity-70 grayscale hover:grayscale-0 transition-all duration-500">
                      <div className="flex items-center gap-3">
                        <ShieldCheck className="text-brand-green" size={24} />
                        <span className="text-sm font-bold text-brand-black">{t('دفع آمن 100%', '100% Secure Payment')}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Truck className="text-brand-green" size={24} />
                        <span className="text-sm font-bold text-brand-black">{t('شحن لجميع الإمارات', 'Shipping Across UAE')}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <RotateCcw className="text-brand-green" size={24} />
                        <span className="text-sm font-bold text-brand-black">{t('إرجاع سهل خلال 14 يوم', 'Easy 14-Day Returns')}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Award className="text-brand-green" size={24} />
                        <span className="text-sm font-bold text-brand-black">{t('منتجات إماراتية أصلية', 'Authentic Emirati Products')}</span>
                      </div>
                    </div>
                  </div>
                </div>

            {/* Categories */}
            <section className="py-24 bg-white overflow-hidden">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <SectionHeader 
                  title={t('تسوق حسب الفئات', 'Shop by Category')}
                  subtitle={t('استكشف عالم من الأصالة الإماراتية', 'Explore a world of Emirati authenticity')}
                  onViewAll={() => { setSelectedCategory(null); setView('listings'); setCurrentPage(1); }}
                  t={t}
                  lang={lang}
                />

                <div className="flex gap-10 overflow-x-auto no-scrollbar pb-10 -mx-4 px-4">
                  {categories.map((cat) => (
                    <CategoryCard 
                      key={cat.id}
                      category={cat}
                      isSelected={selectedCategory === cat.id}
                      onClick={() => {
                        setSelectedCategory(selectedCategory === cat.id ? null : cat.id);
                        setView('listings');
                        setCurrentPage(1);
                      }}
                      t={t}
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* Best Sellers Section */}
            <section className="py-24 bg-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <SectionHeader 
                  title={t('الأكثر مبيعاً', 'Best Sellers')}
                  subtitle={t('المنتجات التي نالت إعجاب الجميع هذا الموسم', 'Products that everyone loved this season')}
                  onViewAll={() => { setSelectedCategory(null); setView('listings'); setCurrentPage(1); }}
                  t={t}
                  lang={lang}
                />

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-10">
                  {bestSellers.map((product) => (
                    <ProductCard 
                      key={`best-${product.id}`}
                      product={product}
                      t={t}
                      lang={lang}
                      openProduct={openProduct}
                      addToCart={addToCart}
                      toggleWishlist={toggleWishlist}
                      isWishlisted={wishlist.includes(product.id)}
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* Artisan Stories Section */}
            <section className="py-24 bg-brand-black text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-96 h-96 bg-brand-gold/10 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/2" />
              <div className="absolute bottom-0 left-0 w-96 h-96 bg-brand-green/10 rounded-full blur-[120px] translate-y-1/2 -translate-x-1/2" />
              
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-6">
                  <div className="max-w-2xl">
                    <h2 className="text-3xl md:text-5xl font-black mb-6 tracking-tight">
                      {t('حكايات من قلب الإمارات', 'Stories from the Heart of UAE')}
                    </h2>
                    <p className="text-gray-400 font-medium text-lg leading-relaxed">
                      {t('خلف كل منتج حكاية شغف وتراث. تعرف على الحرفيين الذين يبدعون في الحفاظ على هويتنا الإماراتية.', 'Behind every product is a story of passion and heritage. Meet the artisans who excel in preserving our Emirati identity.')}
                    </p>
                  </div>
                  <button className="bg-brand-gold text-brand-black px-8 py-3 rounded-full font-bold hover:bg-white transition-all">
                    {t('اكتشف جميع القصص', 'Discover All Stories')}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  {artisanStories.map((story) => (
                    <motion.div 
                      key={story.id}
                      whileHover={{ y: -10 }}
                      className="group cursor-pointer"
                    >
                      <div className="relative aspect-[16/9] rounded-[2rem] overflow-hidden mb-8 shadow-2xl">
                        <img 
                          src={story.image} 
                          alt={story.nameEn} 
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                        <div className="absolute bottom-8 left-8 right-8">
                          <div className="flex items-center gap-3 mb-3">
                            <MapPin size={16} className="text-brand-gold" />
                            <span className="text-sm font-bold text-brand-gold uppercase tracking-widest">
                              {t(story.locationAr, story.locationEn)}
                            </span>
                          </div>
                          <h3 className="text-2xl font-black text-white">{t(story.titleAr, story.titleEn)}</h3>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-brand-gold flex items-center justify-center text-brand-black font-black text-lg">
                          {story.nameEn.charAt(0)}
                        </div>
                        <div>
                          <div className="text-lg font-black text-white">{t(story.nameAr, story.nameEn)}</div>
                          <div className="text-sm text-gray-500 font-bold">{t('حرفي معتمد', 'Certified Artisan')}</div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </section>

            {/* New Arrivals Section */}
            <section className="py-24 bg-brand-cream/20">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <SectionHeader 
                  title={t('وصل حديثاً', 'New Arrivals')}
                  subtitle={t('أحدث المنتجات من ورش الحرفيين', 'The latest products from artisan workshops')}
                  onViewAll={() => { setSelectedCategory(null); setView('listings'); setCurrentPage(1); }}
                  t={t}
                  lang={lang}
                />

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-10">
                  {newArrivals.map((product) => (
                    <ProductCard 
                      key={`new-${product.id}`}
                      product={product}
                      t={t}
                      lang={lang}
                      openProduct={openProduct}
                      addToCart={addToCart}
                      toggleWishlist={toggleWishlist}
                      isWishlisted={wishlist.includes(product.id)}
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* Why Choose Bayt Salem? Section */}
            <section className="py-24 bg-white">
              <div className="max-w-5xl mx-auto px-4 text-center">
                <div className="bg-brand-cream/30 rounded-[3rem] p-12 md:p-20 border border-brand-cream/50 shadow-sm">
                  <h2 className="text-4xl font-bold text-brand-black mb-10">
                    {t('لماذا تختار بيت سالم؟', 'Why Choose Bayt Salem?')}
                  </h2>
                  <div className="space-y-8 text-gray-600 text-lg leading-relaxed max-w-3xl mx-auto font-medium">
                    <p>
                      {t(
                        'في قلب الإمارات، تزدهر المواهب وتولد المنتجات التي تروي قصة تراث غني ومستقبل واعد. "بيت سالم" هو أكثر من مجرد سوق إلكتروني؛ إنه وجهة تحتفي بالإبداع المحلي وتدعم الأسر المنتجة والشركات الصغيرة في جميع أنحاء الدولة. نحن نؤمن بأن شراء منتج "صنع في الإمارات" هو استثمار في مجتمعنا واقتصادنا.',
                        'In the heart of the UAE, talents flourish and products are born that tell a story of rich heritage and a promising future. "Bayt Salem" is more than just an online marketplace; it is a destination that celebrates local creativity and supports productive families and small businesses across the country. We believe that buying a "Made in UAE" product is an investment in our community and our economy.'
                      )}
                    </p>
                    <p>
                      {t(
                        'من خلال منصتنا، نجمع لك أفضل ما يقدمه الحرفيون والمصممون والمنتجون الإماراتيون. من العطور والبخور الفاخر، إلى الأزياء التراثية العصرية، والمأكولات المحلية الشهية، والهدايا الفريدة التي تحمل بصمة إماراتية. كل منتج على بيت سالم له قصة، وكل عملية شراء تدعم حلماً.',
                        'Through our platform, we bring you the best of what Emirati artisans, designers, and producers have to offer. From luxury perfumes and incense, to modern traditional fashion, delicious local food, and unique gifts that carry an Emirati imprint. Every product on Bayt Salem has a story, and every purchase supports a dream.'
                      )}
                    </p>
                    <p>
                      {t(
                        'انضم إلينا في رحلتنا لدعم المنتجات المحلية، واكتشف كنوزاً مصنوعة بحب وشغف على أرض الإمارات. تسوق بثقة، وكن جزءاً من قصة نجاح المنتج الإماراتي.',
                        'Join us in our journey to support local products, and discover treasures made with love and passion on the land of the UAE. Shop with confidence, and be part of the success story of the Emirati product.'
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Stories of Handcrafted Excellence Section */}
            <section className="py-20">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="bg-white rounded-[3rem] overflow-hidden shadow-xl border border-gray-100 flex flex-col lg:flex-row items-center">
                  <div className="lg:w-1/2 p-12 md:p-20 text-center lg:text-right">
                    <h2 className="text-4xl font-bold text-brand-black mb-6">
                      {t('حكايات من صنع أيدينا', 'Stories of Handcrafted Excellence')}
                    </h2>
                    <p className="text-xl text-gray-500 mb-10 font-medium">
                      {t('شاهدوا قصص الحرفيين الإماراتيين وإبداعاتهم.', 'Watch the stories of Emirati artisans and their creations.')}
                    </p>
                    <button className="bg-uae-red text-white px-10 py-4 rounded-2xl font-bold text-lg hover:bg-brand-black transition-all shadow-lg">
                      {t('اكتشف الحرفيين', 'Discover Artisans')}
                    </button>
                  </div>
                  <div className="lg:w-1/2 h-[400px] lg:h-[600px] w-full">
                    <img 
                      src={getFirebaseStorageUrl('assets/about/artisan_story.jpg')} 
                      alt="Arabic Spices" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Featured Products */}
            <section ref={productsRef} className="py-20">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <SectionHeader 
                  title={t('مختارات بيت سالم', 'Bayt Salem\'s Picks')}
                  subtitle={t('أجمل الصوغات من أيادي إماراتية', 'The most beautiful gifts from Emirati hands')}
                  onViewAll={() => { setSelectedCategory(null); setView('listings'); setCurrentPage(1); }}
                  t={t}
                  lang={lang}
                />

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-10">
                  {trendingProducts.map((product, index) => (
                    <Fragment key={product.id}>
                      {index === 4 && (
                        <div className="bg-brand-cream/30 rounded-3xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center p-8 text-center min-h-[400px]">
                          <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Sponsored</span>
                          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-brand-green mb-6 shadow-sm">
                            <Sparkles size={32} />
                          </div>
                          <h4 className="text-lg font-bold text-brand-black mb-2">{t('أعلن هنا', 'Advertise Here')}</h4>
                          <p className="text-sm text-gray-500 mb-8">{t('صل لآلاف المتسوقين المهتمين بالمنتجات الإماراتية.', 'Reach thousands of shoppers interested in Emirati products.')}</p>
                          <div className="w-full bg-gray-100 h-24 rounded-xl flex items-center justify-center text-gray-400 text-xs font-bold">
                            [Google AdSense Card]
                          </div>
                        </div>
                      )}
                      <ProductCard 
                        product={product}
                        t={t}
                        lang={lang}
                        openProduct={openProduct}
                        addToCart={addToCart}
                        toggleWishlist={toggleWishlist}
                        isWishlisted={wishlist.includes(product.id)}
                      />
                    </Fragment>
                  ))}
                </div>
              </div>
            </section>

            <AdSensePlaceholder className="py-12" />

            {/* Promo Banners */}
            <section className="py-20 bg-brand-cream">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="bg-brand-black text-white p-12 rounded-[2.5rem] relative overflow-hidden group">
                    <div className="relative z-10">
                      <h3 className="text-3xl font-bold mb-6">{t('خطة الأعمال - ٥٠٠ درهم', 'Business Plan - 500 AED')}</h3>
                      <p className="mb-8 text-gray-400 text-lg leading-relaxed">{t('وسع تجارتك ووصل لأكبر عدد من الزبائن. ارفع حتى ١٠٠ منتج!', 'Expand your business and reach more customers. List up to 100 products!')}</p>
                      <button className="bg-brand-green text-white px-10 py-3.5 rounded-2xl font-bold hover:bg-white hover:text-brand-green transition-all shadow-lg">{t('اشترك الآن', 'Subscribe Now')}</button>
                    </div>
                  </div>
                  <div className="bg-brand-green text-white p-12 rounded-[2.5rem] relative overflow-hidden group">
                    <div className="relative z-10">
                      <h3 className="text-3xl font-bold mb-6">{t('للأسر المنتجة - مجاناً', 'For Families - Free')}</h3>
                      <p className="mb-8 text-brand-cream/80 text-lg leading-relaxed">{t('ابدأ رحلتك معنا اليوم. ارفع حتى ١٠ منتجات مجاناً للأبد!', 'Start your journey with us today. List up to 10 products for free forever!')}</p>
                      <button 
                        onClick={() => setView('auth')}
                        className="bg-white text-brand-green px-10 py-3.5 rounded-2xl font-bold hover:bg-brand-black hover:text-white transition-all shadow-lg"
                      >
                        {t('ابدأ الآن', 'Start Now')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* AdSense Placeholder */}

            {/* Newsletter */}
            <section className="py-24 bg-brand-black text-white relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-full bg-brand-black opacity-10 bg-cover bg-center" style={{ backgroundImage: `url(${getFirebaseStorageUrl('assets/footer/footer_bg.jpg')})` }} />
              <div className="max-w-4xl mx-auto px-4 text-center relative z-10">
                <div className="w-20 h-20 bg-brand-gold rounded-full flex items-center justify-center text-brand-black mx-auto mb-8 shadow-2xl">
                  <Bird size={40} />
                </div>
                <h2 className="text-4xl md:text-5xl font-black mb-6 tracking-tight">{t('خلك قريب منا', 'Stay Close to Us')}</h2>
                <p className="text-gray-400 text-lg mb-12 leading-relaxed font-medium max-w-2xl mx-auto">
                  {t('اشترك في نشرتنا ليصلك كل جديد عن منتجاتنا وعروضنا التراثية الحصرية وقصص حرفيينا المبدعين.', 'Subscribe to our newsletter to receive updates on our exclusive heritage products, offers, and stories of our creative artisans.')}
                </p>
                <form className="flex flex-col sm:flex-row gap-4 max-w-xl mx-auto">
                  <input 
                    type="email" 
                    placeholder={t('بريدك الإلكتروني', 'Your Email')}
                    className="flex-1 px-8 py-5 rounded-2xl bg-white/10 border border-white/20 text-white placeholder:text-gray-500 focus:ring-2 focus:ring-brand-gold outline-none font-bold backdrop-blur-md"
                  />
                  <button className="bg-brand-gold text-brand-black px-12 py-5 rounded-2xl font-black hover:bg-white transition-all shadow-2xl">
                    {t('اشترك الآن', 'Subscribe Now')}
                  </button>
                </form>
                <p className="mt-6 text-xs text-gray-500 font-bold uppercase tracking-widest">
                  {t('نحن نحترم خصوصيتك. يمكنك إلغاء الاشتراك في أي وقت.', 'We respect your privacy. You can unsubscribe at any time.')}
                </p>
              </div>
            </section>
          </>
        ) : view === 'listings' ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
              <div>
                <h1 className="text-4xl font-bold text-brand-black mb-2">{t('جميع المنتجات', 'All Products')}</h1>
                <p className="text-gray-500 font-medium">{t(`عرض ${allFilteredProducts.length} منتج`, `Showing ${allFilteredProducts.length} products`)}</p>
              </div>
              
              <div className="flex flex-wrap gap-4 w-full md:w-auto">
                {/* Sort Dropdown */}
                <div className="relative flex-1 md:flex-none">
                  <select 
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full appearance-none bg-white border border-gray-200 px-6 py-3 rounded-2xl font-bold text-brand-black outline-none focus:ring-2 focus:ring-brand-green pr-12"
                  >
                    <option value="newest">{t('الأحدث', 'Newest')}</option>
                    <option value="price-low">{t('السعر: من الأقل للأعلى', 'Price: Low to High')}</option>
                    <option value="price-high">{t('السعر: من الأعلى للأقل', 'Price: High to Low')}</option>
                  </select>
                  <ArrowUpDown size={18} className={`absolute ${lang === 'ar' ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none`} />
                </div>

                {/* Category Filter */}
                <div className="relative flex-1 md:flex-none">
                  <select 
                    value={selectedCategory || ''}
                    onChange={(e) => setSelectedCategory(e.target.value || null)}
                    className="w-full appearance-none bg-white border border-gray-200 px-6 py-3 rounded-2xl font-bold text-brand-black outline-none focus:ring-2 focus:ring-brand-green pr-12"
                  >
                    <option value="">{t('جميع الفئات', 'All Categories')}</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{t(cat.nameAr, cat.nameEn)}</option>
                    ))}
                  </select>
                  <Filter size={18} className={`absolute ${lang === 'ar' ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none`} />
                </div>
              </div>
            </div>

            {/* Price Range Filter */}
            <div className="bg-brand-cream/30 p-8 rounded-[2rem] mb-12 border border-brand-cream">
              <div className="flex flex-col md:flex-row items-center gap-8">
                <div className="flex-1 w-full">
                  <label className="block text-sm font-bold text-brand-black mb-4">{t('نطاق السعر', 'Price Range')}</label>
                  <div className="flex items-center gap-4">
                    <input 
                      type="range" 
                      min="0" 
                      max="1000" 
                      value={priceRange[1]}
                      onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                      className="flex-1 accent-brand-green h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="font-bold text-brand-green min-w-[100px] text-center">
                      {priceRange[0]} - {priceRange[1]} {t('د.إ', 'AED')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-10">
              {paginatedProducts.map((product) => (
                <ProductCard 
                  key={product.id}
                  product={product}
                  t={t}
                  lang={lang}
                  openProduct={openProduct}
                  addToCart={addToCart}
                  toggleWishlist={toggleWishlist}
                  isWishlisted={wishlist.includes(product.id)}
                />
              ))}
            </div>

            {/* Empty State */}
            {paginatedProducts.length === 0 && (
              <div className="py-24 text-center">
                <div className="w-24 h-24 bg-brand-cream rounded-full flex items-center justify-center text-brand-green mx-auto mb-6">
                  <Search size={48} />
                </div>
                <h3 className="text-2xl font-bold text-brand-black mb-2">{t('لا توجد نتائج', 'No results found')}</h3>
                <p className="text-gray-500 font-medium mb-8">{t('جرب تغيير الفلاتر أو البحث عن شيء آخر', 'Try changing the filters or searching for something else')}</p>
                <button 
                  onClick={() => { setSelectedCategory(null); setPriceRange([0, 1000]); setSearchQuery(''); }}
                  className="bg-brand-green text-white px-8 py-3 rounded-2xl font-bold hover:bg-brand-black transition-all"
                >
                  {t('إعادة ضبط الفلاتر', 'Reset Filters')}
                </button>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-20 flex justify-center items-center gap-4">
                <button 
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => prev - 1)}
                  className="p-4 rounded-2xl border border-gray-200 text-brand-black hover:bg-brand-cream disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronLeft size={24} className={lang === 'ar' ? 'rotate-180' : ''} />
                </button>
                
                <div className="flex gap-2">
                  {[...Array(totalPages)].map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`w-12 h-12 rounded-2xl font-bold transition-all ${
                        currentPage === i + 1 
                          ? 'bg-brand-green text-white shadow-lg shadow-brand-green/30' 
                          : 'bg-white border border-gray-200 text-brand-black hover:bg-brand-cream'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>

                <button 
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => prev + 1)}
                  className="p-4 rounded-2xl border border-gray-200 text-brand-black hover:bg-brand-cream disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronRight size={24} className={lang === 'ar' ? 'rotate-180' : ''} />
                </button>
              </div>
            )}
          </div>
        ) : view === 'product' && selectedProduct ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <button 
              onClick={() => setView('home')}
              className="flex items-center gap-2 text-brand-green font-bold mb-8 hover:underline"
            >
              <ChevronRight size={20} className={lang === 'ar' ? '' : 'rotate-180'} />
              {t('العودة للتسوق', 'Back to Shopping')}
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
              {/* Product Image */}
              <motion.div 
                initial={{ opacity: 0, x: lang === 'ar' ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="rounded-[3rem] overflow-hidden shadow-2xl border border-gray-100 h-[500px] md:h-[700px]"
              >
                <ProductImage 
                  product={selectedProduct}
                  className="w-full h-full object-cover"
                  priority="high"
                />
              </motion.div>

              {/* Product Info */}
              <motion.div 
                initial={{ opacity: 0, x: lang === 'ar' ? -20 : 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex flex-col relative z-10"
              >
                <div className="flex items-center gap-3 mb-4">
                  <span className="bg-brand-cream text-brand-green px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm">
                    {t(categories.find(c => c.id === selectedProduct.category)?.nameAr || '', categories.find(c => c.id === selectedProduct.category)?.nameEn || '')}
                  </span>
                  {selectedProduct.stockStatus === 'in-stock' ? (
                    <span className="bg-green-100 text-green-700 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
                      <CheckCircle2 size={12} />
                      {t('متوفر', 'In Stock')}
                    </span>
                  ) : selectedProduct.stockStatus === 'low-stock' ? (
                    <span className="bg-amber-100 text-amber-700 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
                      <AlertCircle size={12} />
                      {t('كمية محدودة', 'Low Stock')}
                    </span>
                  ) : (
                    <span className="bg-red-100 text-red-700 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
                      <X size={12} />
                      {t('نفذت الكمية', 'Out of Stock')}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-bold text-gray-400 uppercase tracking-widest">
                    {t(selectedProduct.vendorName, selectedProduct.vendorName)}
                  </span>
                  {selectedProduct.isVerifiedSeller && (
                    <div className="flex items-center gap-1 bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-tighter">
                      <CheckCircle2 size={10} />
                      {t('بائع موثوق', 'Verified')}
                    </div>
                  )}
                </div>

                <h1 className="text-4xl md:text-5xl font-bold text-brand-black mb-6 leading-tight">
                  {t(selectedProduct.nameAr, selectedProduct.nameEn)}
                </h1>

                <div className="flex items-center gap-4 mb-8">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={20} fill={i < 4 ? 'currentColor' : 'none'} className={i < 4 ? 'text-yellow-400' : 'text-gray-200'} />
                    ))}
                  </div>
                  <span className="text-sm text-gray-500 font-bold">
                    4.8 {t('من ٥', 'out of 5')} ({selectedProduct.reviews.length} {t('تقييم', 'reviews')})
                  </span>
                </div>

                <div className="text-3xl font-black text-brand-black mb-10">
                  {selectedProduct.price.toFixed(2)} <span className="text-lg font-bold">{t('د.إ', 'AED')}</span>
                </div>

                <div className="prose prose-lg text-gray-600 mb-8 font-medium leading-relaxed">
                  <p>{t(selectedProduct.descriptionAr, selectedProduct.descriptionEn)}</p>
                </div>

                {/* Product Meta Info */}
                <div className="grid grid-cols-2 gap-6 mb-10 bg-gray-50 p-6 rounded-3xl border border-gray-100">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('المنشأ', 'Origin')}</span>
                    <div className="flex items-center gap-2 font-bold text-brand-black">
                      <MapPin size={14} className="text-brand-green" />
                      {t(selectedProduct.emirateOrigin || 'الإمارات', selectedProduct.emirateOrigin || 'UAE')}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('التوصيل المتوقع', 'Estimated Delivery')}</span>
                    <div className="flex items-center gap-2 font-bold text-brand-black">
                      <Truck size={14} className="text-brand-green" />
                      {t(selectedProduct.shippingEstimateAr || 'خلال ٣ أيام', selectedProduct.shippingEstimateAr || 'Within 3 days')}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('سياسة الإرجاع', 'Return Policy')}</span>
                    <div className="flex items-center gap-2 font-bold text-brand-black">
                      <RotateCcw size={14} className="text-brand-green" />
                      {t(selectedProduct.returnPolicyAr || 'إرجاع خلال ١٤ يوم', selectedProduct.returnPolicyEn || '14-Day Returns')}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('الرقم الضريبي', 'SKU')}</span>
                    <div className="flex items-center gap-2 font-bold text-brand-black">
                      <Package size={14} className="text-brand-green" />
                      {selectedProduct.sku || 'BS-PROD-001'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 mt-auto">
                  <button 
                    onClick={() => addToCart(selectedProduct)}
                    className="flex-1 bg-brand-black text-white py-5 rounded-2xl font-bold text-xl shadow-xl hover:bg-brand-green transition-all flex items-center justify-center gap-3"
                  >
                    <ShoppingCart size={24} />
                    {t('إضافة للسلة', 'Add to Cart')}
                  </button>
                  <button className="p-5 border-2 border-gray-100 text-brand-black rounded-2xl hover:bg-gray-50 transition-all">
                    <Heart size={24} />
                  </button>
                </div>

                {/* Trust Badges */}
                <div className="grid grid-cols-3 gap-4 mt-12 pt-12 border-t border-gray-100">
                  <div className="text-center">
                    <div className="w-10 h-10 bg-brand-cream rounded-full flex items-center justify-center text-brand-green mx-auto mb-2">
                      <Bird size={20} />
                    </div>
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter">{t('صنع في الإمارات', 'Made in UAE')}</span>
                  </div>
                  <div className="text-center">
                    <div className="w-10 h-10 bg-brand-cream rounded-full flex items-center justify-center text-brand-green mx-auto mb-2">
                      <Sparkles size={20} />
                    </div>
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter">{t('جودة عالية', 'High Quality')}</span>
                  </div>
                  <div className="text-center">
                    <div className="w-10 h-10 bg-brand-cream rounded-full flex items-center justify-center text-brand-green mx-auto mb-2">
                      <CheckCircle2 size={20} />
                    </div>
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter">{t('تاجر موثوق', 'Verified Vendor')}</span>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Reviews Section */}
            <div className="mt-24 pt-24 border-t border-gray-100">
              <h2 className="text-3xl font-bold text-brand-black mb-12">{t('آراء العملاء', 'Customer Reviews')}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {selectedProduct.reviews.map((review) => (
                  <div key={review.id} className="bg-gray-50 p-8 rounded-[2rem] border border-gray-100">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-brand-green font-bold shadow-sm">
                          {review.userName[0]}
                        </div>
                        <div>
                          <div className="font-bold text-brand-black">{review.userName}</div>
                          <div className="text-xs text-gray-400">{review.date}</div>
                        </div>
                      </div>
                      <div className="flex text-yellow-400">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={14} fill={i < review.rating ? 'currentColor' : 'none'} className={i < review.rating ? 'text-yellow-400' : 'text-gray-200'} />
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-600 font-medium leading-relaxed">{review.comment}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Related Products Section */}
            <div className="mt-24 pt-24 border-t border-gray-100">
              <SectionHeader 
                title={t('منتجات قد تعجبك', 'You May Also Like')}
                subtitle={t('مختارات مشابهة لهذا المنتج', 'Similar picks to this product')}
                onViewAll={() => { setSelectedCategory(selectedProduct.category); setView('listings'); setCurrentPage(1); }}
                t={t}
                lang={lang}
              />
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-10">
                {products
                  .filter(p => p.category === selectedProduct.category && p.id !== selectedProduct.id)
                  .slice(0, 4)
                  .map(product => (
                    <ProductCard 
                      key={`related-${product.id}`}
                      product={product}
                      t={t}
                      lang={lang}
                      openProduct={openProduct}
                      addToCart={addToCart}
                      toggleWishlist={toggleWishlist}
                      isWishlisted={wishlist.includes(product.id)}
                    />
                  ))
                }
              </div>
            </div>
          </div>
        ) : view === 'cart' ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <h1 className="text-4xl font-black text-brand-black mb-12">{t('سلة التسوق', 'Shopping Cart')}</h1>
            
            {cart.length === 0 ? (
              <div className="text-center py-24 bg-white rounded-[3rem] border-2 border-dashed border-gray-100">
                <div className="w-24 h-24 bg-brand-cream rounded-full flex items-center justify-center text-brand-green mx-auto mb-8">
                  <ShoppingCart size={48} />
                </div>
                <h2 className="text-2xl font-bold text-brand-black mb-4">{t('سلتك فارغة حالياً', 'Your cart is currently empty')}</h2>
                <p className="text-gray-500 mb-10 max-w-md mx-auto">{t('ابدأ بالتسوق وأضف بعض المنتجات الرائعة إلى سلتك.', 'Start shopping and add some amazing products to your cart.')}</p>
                <button 
                  onClick={() => setView('home')}
                  className="bg-brand-black text-white px-10 py-4 rounded-2xl font-bold hover:bg-brand-green transition-all shadow-xl"
                >
                  {t('اكتشف المنتجات', 'Discover Products')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                <div className="lg:col-span-2 space-y-6">
                  {cart.map((item, index) => (
                    <motion.div 
                      key={`${item.id}-${index}`}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white p-6 rounded-3xl border border-gray-100 flex items-center gap-6 group hover:shadow-lg transition-all"
                    >
                      <div className="w-24 h-24 rounded-2xl overflow-hidden flex-shrink-0">
                        <img src={item.image} alt={item.nameEn} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-brand-black text-lg mb-1">{t(item.nameAr, item.nameEn)}</h3>
                            <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">{t(item.vendorName, item.vendorName)}</p>
                          </div>
                          <button 
                            onClick={() => setCart(cart.filter((_, i) => i !== index))}
                            className="text-gray-300 hover:text-red-500 transition-colors p-2"
                          >
                            <Trash2 size={20} />
                          </button>
                        </div>
                        <div className="flex justify-between items-center mt-4">
                          <div className="flex items-center gap-4 bg-gray-50 rounded-xl p-1">
                            <button className="w-8 h-8 flex items-center justify-center text-brand-black hover:bg-white rounded-lg transition-all">-</button>
                            <span className="font-bold text-sm">1</span>
                            <button className="w-8 h-8 flex items-center justify-center text-brand-black hover:bg-white rounded-lg transition-all">+</button>
                          </div>
                          <div className="font-black text-brand-black">{item.price.toFixed(2)} AED</div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
                
                <div className="lg:col-span-1">
                  <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-xl sticky top-32">
                    <h3 className="text-xl font-bold text-brand-black mb-8 pb-4 border-b border-gray-50">{t('ملخص الطلب', 'Order Summary')}</h3>
                    <div className="space-y-4 mb-8">
                      <div className="flex justify-between text-gray-500 font-medium">
                        <span>{t('المجموع الفرعي', 'Subtotal')}</span>
                        <span>{cart.reduce((sum, item) => sum + item.price, 0).toFixed(2)} AED</span>
                      </div>
                      <div className="flex justify-between text-gray-500 font-medium">
                        <span>{t('رسوم التوصيل', 'Shipping')}</span>
                        <span className="text-brand-green font-bold">{t('مجاني', 'FREE')}</span>
                      </div>
                      <div className="flex justify-between text-gray-500 font-medium">
                        <span>{t('ضريبة القيمة المضافة (٥٪)', 'VAT (5%)')}</span>
                        <span>{(cart.reduce((sum, item) => sum + item.price, 0) * 0.05).toFixed(2)} AED</span>
                      </div>
                      <div className="pt-4 border-t border-gray-50 flex justify-between text-xl font-black text-brand-black">
                        <span>{t('الإجمالي', 'Total')}</span>
                        <span>{(cart.reduce((sum, item) => sum + item.price, 0) * 1.05).toFixed(2)} AED</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => setView('checkout')}
                      className="w-full bg-brand-black text-white py-5 rounded-2xl font-bold text-lg hover:bg-brand-green transition-all shadow-xl flex items-center justify-center gap-3"
                    >
                      {t('إتمام الشراء', 'Proceed to Checkout')}
                      <ChevronRight size={20} className={lang === 'ar' ? 'rotate-180' : ''} />
                    </button>
                    <div className="mt-6 flex items-center justify-center gap-4 text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                      <div className="flex items-center gap-1"><Shield size={12} /> {t('دفع آمن', 'Secure Payment')}</div>
                      <div className="flex items-center gap-1"><Truck size={12} /> {t('توصيل سريع', 'Fast Delivery')}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : view === 'checkout' ? (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <h1 className="text-4xl font-black text-brand-black mb-12 text-center">{t('إتمام الطلب', 'Checkout')}</h1>
            
            <div className="bg-white p-10 rounded-[3rem] border border-gray-100 shadow-2xl">
              <div className="space-y-8">
                <div>
                  <h3 className="text-xl font-bold text-brand-black mb-6 flex items-center gap-3">
                    <div className="w-8 h-8 bg-brand-cream rounded-full flex items-center justify-center text-brand-green text-sm">1</div>
                    {t('معلومات التوصيل', 'Shipping Information')}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input type="text" placeholder={t('الاسم الكامل', 'Full Name')} className="w-full px-5 py-4 rounded-xl bg-gray-50 border border-gray-100 focus:ring-2 focus:ring-brand-green outline-none font-medium" />
                    <input type="tel" placeholder={t('رقم الهاتف', 'Phone Number')} className="w-full px-5 py-4 rounded-xl bg-gray-50 border border-gray-100 focus:ring-2 focus:ring-brand-green outline-none font-medium" />
                    <div className="md:col-span-2">
                      <select className="w-full px-5 py-4 rounded-xl bg-gray-50 border border-gray-100 focus:ring-2 focus:ring-brand-green outline-none font-medium">
                        <option>{t('اختر الإمارة', 'Select Emirate')}</option>
                        <option>أبوظبي (Abu Dhabi)</option>
                        <option>دبي (Dubai)</option>
                        <option>الشارقة (Sharjah)</option>
                        <option>عجمان (Ajman)</option>
                        <option>أم القيوين (Umm Al Quwain)</option>
                        <option>رأس الخيمة (Ras Al Khaimah)</option>
                        <option>الفجيرة (Fujairah)</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <textarea placeholder={t('العنوان بالتفصيل', 'Detailed Address')} className="w-full px-5 py-4 rounded-xl bg-gray-50 border border-gray-100 focus:ring-2 focus:ring-brand-green outline-none font-medium h-32"></textarea>
                    </div>
                  </div>
                </div>

                <div className="pt-8 border-t border-gray-50">
                  <h3 className="text-xl font-bold text-brand-black mb-6 flex items-center gap-3">
                    <div className="w-8 h-8 bg-brand-cream rounded-full flex items-center justify-center text-brand-green text-sm">2</div>
                    {t('طريقة الدفع', 'Payment Method')}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="border-2 border-brand-green bg-brand-cream/20 p-5 rounded-2xl flex items-center gap-4 cursor-pointer">
                      <div className="w-5 h-5 rounded-full border-4 border-brand-green bg-white" />
                      <div className="font-bold text-brand-black">{t('الدفع عند الاستلام', 'Cash on Delivery')}</div>
                    </div>
                    <div className="border-2 border-gray-100 p-5 rounded-2xl flex items-center gap-4 cursor-pointer opacity-50">
                      <div className="w-5 h-5 rounded-full border-2 border-gray-200 bg-white" />
                      <div className="font-bold text-gray-400">{t('بطاقة ائتمان (قريباً)', 'Credit Card (Soon)')}</div>
                    </div>
                  </div>
                </div>

                <div className="pt-12">
                  <button 
                    onClick={() => {
                      alert(t('تم استلام طلبك بنجاح! شكراً لتسوقك من بيت سالم.', 'Your order has been received successfully! Thank you for shopping at Bayt Salem.'));
                      setCart([]);
                      setView('home');
                    }}
                    className="w-full bg-brand-black text-white py-6 rounded-2xl font-black text-xl hover:bg-brand-green transition-all shadow-2xl"
                  >
                    {t('تأكيد الطلب', 'Confirm Order')} — {(cart.reduce((sum, item) => sum + item.price, 0) * 1.05).toFixed(2)} AED
                  </button>
                  <p className="text-center text-gray-400 text-xs mt-6 font-bold uppercase tracking-widest">
                    {t('بالضغط على تأكيد الطلب، أنت توافق على الشروط والأحكام', 'By clicking Confirm Order, you agree to the Terms & Conditions')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : view === 'admin' ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="flex justify-between items-center mb-12">
              <h1 className="text-4xl font-bold text-brand-black">{t('إدارة المنتجات', 'Product Management')}</h1>
              <button className="bg-brand-green text-white px-8 py-3 rounded-2xl flex items-center font-bold shadow-lg">
                <Plus size={24} className="mx-1" /> {t('إضافة منتج جديد', 'Add New Product')}
              </button>
            </div>

            <div className="bg-white rounded-[2rem] shadow-sm overflow-hidden border border-gray-50">
              <table className="w-full text-right rtl:text-right ltr:text-left">
                <thead className="bg-brand-cream text-brand-black uppercase text-sm font-bold">
                  <tr>
                    <th className="px-8 py-6">{t('المنتج', 'Product')}</th>
                    <th className="px-8 py-6">{t('الفئة', 'Category')}</th>
                    <th className="px-8 py-6">{t('التاجر', 'Vendor')}</th>
                    <th className="px-8 py-6">{t('السعر', 'Price')}</th>
                    <th className="px-8 py-6 text-center">{t('الإجراءات', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-brand-cream/30 transition-colors">
                      <td className="px-8 py-6">
                        <div className="flex items-center">
                          <img src={p.image} className="w-16 h-16 rounded-2xl object-cover mr-4 ml-4 shadow-sm" alt="" />
                          <div>
                            <div className="font-bold text-brand-black text-lg">{t(p.nameAr, p.nameEn)}</div>
                            <div className="text-xs text-gray-400 font-medium">ID: {p.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-sm text-gray-600 font-medium">
                        {t(categories.find(c => c.id === p.category)?.nameAr || '', categories.find(c => c.id === p.category)?.nameEn || '')}
                      </td>
                      <td className="px-8 py-6 text-sm text-gray-600 font-medium">{p.vendorName}</td>
                      <td className="px-8 py-6 font-bold text-brand-green text-lg">{p.price} AED</td>
                      <td className="px-8 py-6">
                        <div className="flex justify-center space-x-3 rtl:space-x-reverse">
                          <button className="p-3 text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"><Edit size={20} /></button>
                          <button onClick={() => deleteProduct(p.id)} className="p-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors"><Trash2 size={20} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="max-w-7xl mx-auto px-4 py-24 text-center">
            <h2 className="text-3xl font-bold text-brand-black mb-4">{t('هذه الصفحة قيد التطوير', 'This page is under development')}</h2>
            <p className="text-gray-500 mb-8">{t('نحن نعمل بجد لتوفير أفضل تجربة لك.', 'We are working hard to provide the best experience for you.')}</p>
            <button onClick={() => setView('home')} className="bg-brand-green text-white px-8 py-3 rounded-2xl font-bold">
              {t('العودة للرئيسية', 'Back to Home')}
            </button>
          </div>
        )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-brand-cream text-brand-black pt-24 pb-12 relative overflow-hidden border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-12 mb-20">
            {/* Logo & Waitlist Section */}
            <div className="md:col-span-3 lg:col-span-2 flex flex-col items-start">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-brand-green shadow-sm mr-3 ml-3 border border-gray-50">
                  <Bird size={24} />
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-2xl font-bold">{t('بيت سالم', 'Bayt Salem')}</span>
                  <span className="text-[10px] font-bold text-brand-green tracking-widest">{t('صنع في الإمارات', 'MADE IN UAE')}</span>
                </div>
              </div>
              <p className="text-gray-500 text-sm leading-relaxed font-medium mb-8 max-w-sm">
                {t(
                  'بيت سالم منصة لدعم المنتج الإماراتي وربط البائع بالمشتري بثقة.',
                  'Bayt Salem is a platform to support Emirati products and connect sellers with buyers with confidence.'
                )}
              </p>
              
              <div className="w-full max-w-sm">
                <h4 className="font-bold text-lg mb-2">{t('انضم إلى قائمة الانتظار', 'Join the Waitlist')}</h4>
                <p className="text-sm text-gray-500 mb-4">{t('كن أول من يعرف عن إطلاقنا الرسمي والبائعين الجدد.', 'Be the first to know about our official launch and new vendors.')}</p>
                <div className="flex gap-2">
                  <input 
                    type="email" 
                    placeholder={t('بريدك الإلكتروني', 'Your Email')}
                    className="flex-1 px-4 py-3 rounded-xl bg-white border border-gray-100 focus:ring-2 focus:ring-brand-green outline-none text-sm"
                  />
                  <button className="bg-uae-red text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-brand-black transition-all shadow-sm">
                    {t('سجلني', 'Register')}
                  </button>
                </div>
              </div>
            </div>

            {/* Shop Column */}
            <div className="flex flex-col">
              <h4 className="font-bold mb-6 text-brand-black text-lg">{t('تسوق', 'Shop')}</h4>
              <ul className="space-y-4 text-gray-500 text-sm font-medium">
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('الأكثر مبيعاً', 'Best Sellers')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('وصل حديثاً', 'New Arrivals')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('العروض', 'Offers')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('الهدايا', 'Gifts')}</a></li>
              </ul>
            </div>

            {/* Account Column */}
            <div className="flex flex-col">
              <h4 className="font-bold mb-6 text-brand-black text-lg">{t('حسابك', 'Your Account')}</h4>
              <ul className="space-y-4 text-gray-500 text-sm font-medium">
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('دخول', 'Login')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('إنشاء حساب', 'Create Account')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('حسابي', 'My Account')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('السلة الحالية', 'Current Cart')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('المفضلة', 'Favorites')}</a></li>
              </ul>
            </div>

            {/* Bayt Salem Column */}
            <div className="flex flex-col">
              <h4 className="font-bold mb-6 text-brand-black text-lg">{t('بيت سالم', 'Bayt Salem')}</h4>
              <ul className="space-y-4 text-gray-500 text-sm font-medium">
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('قصتنا', 'Our Story')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('انضم لنا', 'Join Us')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('شركاء النجاح', 'Success Partners')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('تواصل معنا', 'Contact Us')}</a></li>
              </ul>
            </div>

            {/* Support Column */}
            <div className="flex flex-col">
              <h4 className="font-bold mb-6 text-brand-black text-lg">{t('الدعم', 'Support')}</h4>
              <ul className="space-y-4 text-gray-500 text-sm font-medium">
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('الأسئلة الشائعة', 'FAQ')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('الشحن والتوصيل', 'Shipping & Delivery')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('الإرجاع والاستبدال', 'Returns & Exchanges')}</a></li>
                <li><a href="#" className="hover:text-brand-green transition-colors">{t('الشروط والأحكام', 'Terms & Conditions')}</a></li>
              </ul>
            </div>
          </div>

          {/* Beta Info Box */}
          <div className="bg-white border border-gray-100 rounded-2xl p-6 mb-12 flex items-start gap-4 shadow-sm">
            <div className="bg-brand-cream p-2 rounded-xl text-brand-black">
              <Info size={24} />
            </div>
            <div>
              <h5 className="font-bold text-brand-black mb-1">{t('المنصة في مرحلة تجريبية', 'The platform is in a beta phase')}</h5>
              <p className="text-sm text-gray-500 leading-relaxed">
                {t(
                  'المنتجات والمراجعات المعروضة حالياً هي محتوى تجريبي لأغراض التطوير والعرض فقط. سيتم توفير قوائم البائعين الحقيقية ومراجعات العملاء المعتمدة بعد الإطلاق الرسمي.',
                  'The products and reviews currently displayed are demo content for development and presentation purposes only. Real vendor listings and verified customer reviews will be provided after the official launch.'
                )}
              </p>
            </div>
          </div>

          {/* Payment & Copyright */}
          <div className="text-center">
            <h4 className="font-bold text-sm text-brand-black mb-4">{t('طرق دفع آمنة', 'Secure Payment Methods')}</h4>
            <div className="flex flex-wrap justify-center gap-6 text-xs font-bold text-gray-400 mb-10">
              <span>Tamara</span>
              <span>Tabby</span>
              <span>Google Pay</span>
              <span>Apple Pay</span>
              <span>Mastercard</span>
              <span>Visa</span>
            </div>
            <div className="border-t border-gray-100 pt-10 text-sm text-gray-400 font-bold">
              <p>© 2026 {t('بيت سالم. جميع الحقوق محفوظة.', 'Bayt Salem. All rights reserved.')}</p>
              <p className="mt-3 text-xs opacity-50">Built by Studios Project Management Services - FZE</p>
            </div>
          </div>
        </div>
      </footer>
      {/* Mobile Bottom Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-6 py-3 flex justify-between items-center z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <button 
          onClick={() => setView('home')}
          className={`flex flex-col items-center gap-1 ${view === 'home' ? 'text-brand-green' : 'text-gray-400'}`}
        >
          <Bird size={24} />
          <span className="text-[10px] font-bold">{t('الرئيسية', 'Home')}</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-gray-400">
          <Menu size={24} />
          <span className="text-[10px] font-bold">{t('الفئات', 'Categories')}</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-gray-400 relative">
          <ShoppingCart size={24} />
          {cart.length > 0 && (
            <span className="absolute -top-1 -right-1 bg-uae-red text-white text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
              {cart.length}
            </span>
          )}
          <span className="text-[10px] font-bold">{t('السلة', 'Cart')}</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-gray-400">
          <Heart size={24} />
          <span className="text-[10px] font-bold">{t('المفضلة', 'Favorites')}</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-gray-400">
          <UserIcon size={24} />
          <span className="text-[10px] font-bold">{t('حسابي', 'Account')}</span>
        </button>
      </div>
    </div>
    </ErrorBoundary>
  );
}
