import React from 'react';
import { motion } from 'motion/react';
import { 
  User as UserIcon, 
  Settings, 
  LogOut, 
  ShoppingBag, 
  Heart, 
  MapPin, 
  CreditCard, 
  Bell, 
  ShieldCheck, 
  ChevronRight,
  ChevronLeft,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { User, Language } from '../types';

interface AccountViewProps {
  user: User;
  lang: Language;
  t: (ar: string, en: string) => string;
  onLogout: () => void;
  setView: (view: any) => void;
}

export const AccountView: React.FC<AccountViewProps> = ({ user, lang, t, onLogout, setView }) => {
  const menuItems = [
    { id: 'orders', icon: <ShoppingBag size={20} />, label: t('طلباتي', 'My Orders'), count: 3 },
    { id: 'wishlist', icon: <Heart size={20} />, label: t('المفضلة', 'Wishlist'), count: 12 },
    { id: 'addresses', icon: <MapPin size={20} />, label: t('عناوين التوصيل', 'Delivery Addresses') },
    { id: 'payments', icon: <CreditCard size={20} />, label: t('طرق الدفع', 'Payment Methods') },
    { id: 'notifications', icon: <Bell size={20} />, label: t('التنبيهات', 'Notifications'), count: 5 },
    { id: 'security', icon: <ShieldCheck size={20} />, label: t('الأمان والخصوصية', 'Security & Privacy') },
    { id: 'settings', icon: <Settings size={20} />, label: t('إعدادات الحساب', 'Account Settings') },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100 text-center">
            <div className="relative inline-block mb-4">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-brand-cream shadow-inner">
                {user.profile_photo ? (
                  <img src={user.profile_photo} alt={user.full_name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-brand-cream flex items-center justify-center text-brand-green">
                    <UserIcon size={40} />
                  </div>
                )}
              </div>
              <div className="absolute bottom-0 right-0 bg-brand-green text-white p-1.5 rounded-full border-2 border-white">
                <CheckCircle2 size={14} />
              </div>
            </div>
            <h2 className="text-xl font-black text-brand-black mb-1">{user.full_name}</h2>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-4">{user.email}</p>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-brand-cream/50 rounded-full text-[10px] font-black text-brand-green uppercase tracking-tighter">
              <Clock size={12} />
              {t('عضو منذ ', 'Member since ')} {new Date(user.created_at).getFullYear()}
            </div>
          </div>

          <div className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-gray-100">
            <div className="p-4 space-y-1">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => item.id === 'wishlist' ? setView('wishlist') : null}
                  className="w-full flex items-center justify-between p-4 rounded-2xl hover:bg-brand-cream/30 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="text-gray-400 group-hover:text-brand-green transition-colors">
                      {item.icon}
                    </div>
                    <span className="text-sm font-bold text-brand-black">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.count && (
                      <span className="bg-brand-cream text-brand-green text-[10px] font-black px-2 py-0.5 rounded-full">
                        {item.count}
                      </span>
                    )}
                    <div className="text-gray-300 group-hover:text-brand-green transition-colors">
                      {lang === 'ar' ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
                    </div>
                  </div>
                </button>
              ))}
              <div className="h-[1px] bg-gray-50 my-2 mx-4"></div>
              <button
                onClick={onLogout}
                className="w-full flex items-center gap-4 p-4 rounded-2xl text-red-500 hover:bg-red-50 transition-all group"
              >
                <LogOut size={20} />
                <span className="text-sm font-bold">{t('تسجيل الخروج', 'Logout')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3 space-y-8">
          <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-gray-100">
            <h3 className="text-2xl font-black text-brand-black mb-8">{t('نظرة عامة على الحساب', 'Account Overview')}</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-brand-cream/20 p-6 rounded-3xl border border-brand-cream/50">
                <div className="text-brand-green mb-4">
                  <ShoppingBag size={24} />
                </div>
                <div className="text-2xl font-black text-brand-black mb-1">12</div>
                <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">{t('إجمالي الطلبات', 'Total Orders')}</div>
              </div>
              
              <div className="bg-brand-cream/20 p-6 rounded-3xl border border-brand-cream/50">
                <div className="text-brand-green mb-4">
                  <Heart size={24} />
                </div>
                <div className="text-2xl font-black text-brand-black mb-1">45</div>
                <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">{t('في المفضلة', 'In Wishlist')}</div>
              </div>
              
              <div className="bg-brand-cream/20 p-6 rounded-3xl border border-brand-cream/50">
                <div className="text-brand-green mb-4">
                  <CreditCard size={24} />
                </div>
                <div className="text-2xl font-black text-brand-black mb-1">2,450 <span className="text-xs">AED</span></div>
                <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">{t('إجمالي المشتريات', 'Total Spent')}</div>
              </div>
            </div>

            <div className="mt-12">
              <h4 className="text-lg font-bold text-brand-black mb-6">{t('الطلبات الأخيرة', 'Recent Orders')}</h4>
              <div className="space-y-4">
                {[1, 2].map((order) => (
                  <div key={order} className="flex items-center justify-between p-6 bg-white border border-gray-100 rounded-3xl hover:shadow-md transition-all group">
                    <div className="flex items-center gap-6">
                      <div className="w-16 h-16 bg-brand-cream rounded-2xl flex items-center justify-center text-brand-green">
                        <ShoppingBag size={24} />
                      </div>
                      <div>
                        <div className="text-sm font-black text-brand-black mb-1">#{Math.floor(Math.random() * 90000) + 10000}</div>
                        <div className="text-xs text-gray-400 font-bold">{t('تم التوصيل في ٢٤ مارس ٢٠٢٦', 'Delivered on March 24, 2026')}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-8">
                      <div className="text-right">
                        <div className="text-sm font-black text-brand-black">450.00 AED</div>
                        <div className="text-[10px] text-brand-green font-black uppercase tracking-widest">{t('مكتمل', 'Completed')}</div>
                      </div>
                      <div className="text-gray-300 group-hover:text-brand-green transition-colors">
                        {lang === 'ar' ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <button className="mt-8 text-brand-green font-black text-sm hover:text-brand-gold transition-colors">
                {t('عرض جميع الطلبات', 'View All Orders')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
