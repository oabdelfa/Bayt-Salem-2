import { ReactNode } from 'react';

export interface Review {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
  avatar?: string;
}

export interface Seller {
  id: string;
  nameAr: string;
  nameEn: string;
  logo: string;
  descriptionAr: string;
  descriptionEn: string;
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  emirate: string;
  joinedDate: string;
  specialtyAr: string;
  specialtyEn: string;
}

export interface Product {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  subtitleAr?: string;
  subtitleEn?: string;
  descriptionAr: string;
  descriptionEn: string;
  price: number;
  oldPrice?: number;
  category: string;
  subcategory: string;
  sellerId: string;
  vendorName: string;
  image: string;
  thumbnail: string;
  gallery: string[];
  fallbackImage?: string;
  reviews: Review[];
  rating: number;
  reviewCount: number;
  badges: string[];
  emirateOrigin: string;
  inventoryCount: number;
  stockStatus: 'in-stock' | 'low-stock' | 'out-of-stock';
  sku: string;
  tags: string[];
  attributes: {
    labelAr: string;
    labelEn: string;
    valueAr: string;
    valueEn: string;
  }[];
  shippingEstimateAr: string;
  shippingEstimateEn: string;
  returnPolicyAr?: string;
  returnPolicyEn?: string;
  isHandmade: boolean;
  isReadyToShip: boolean;
  isVerifiedSeller?: boolean;
}

export interface Category {
  id: string;
  nameAr: string;
  nameEn: string;
  icon: ReactNode;
  fallbackImage: string;
  subcategories: {
    id: string;
    nameAr: string;
    nameEn: string;
  }[];
}

export interface Collection {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  image: string;
  tagAr: string;
  tagEn: string;
}

export interface ArtisanStory {
  id: string;
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
  contentAr: string;
  contentEn: string;
  image: string;
  locationAr: string;
  locationEn: string;
}

export interface User {
  id: string;
  full_name: string;
  email: string;
  profile_photo?: string;
  auth_provider: 'google' | 'facebook' | 'email';
  provider_user_id: string;
  phone_number?: string;
  preferred_language: string;
  country: string;
  created_at: string;
  last_login_at: string;
  marketing_opt_in: boolean;
  account_status: 'active' | 'suspended' | 'pending';
}

export type Language = 'ar' | 'en';
export type View = 'home' | 'admin' | 'auth' | 'product' | 'listings' | 'seller' | 'cart' | 'checkout' | 'wishlist' | 'account' | 'artisan-stories' | 'corporate-gifting' | 'about' | 'help' | 'todos';
