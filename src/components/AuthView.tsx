import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail, Lock, Eye, EyeOff, AlertCircle, ArrowRight, ArrowLeft } from 'lucide-react';
import { User, Language } from '../types';

interface AuthViewProps {
  lang: Language;
  t: (ar: string, en: string) => string;
  onLoginSuccess: (user: User) => void;
  onBack: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ lang, t, onLoginSuccess, onBack }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [authConfig, setAuthConfig] = useState<any>(null);

  React.useEffect(() => {
    if (import.meta.env.DEV) {
      // Fetch auth config for developer debug panel
      fetch('/api/auth/config')
        .then(res => res.json())
        .then(data => setAuthConfig(data))
        .catch(err => console.error('Failed to fetch auth config', err));
    }
  }, []);

  const handleSocialLogin = (provider: 'google') => {
    if (provider === 'google') {
      window.location.href = '/api/auth/google';
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'demo@baytsalem.ae', password: 'Demo123!' }),
      });
      const data = await res.json();
      if (res.ok) {
        onLoginSuccess(data.user);
      } else {
        setError(data.error || t('فشل تسجيل الدخول التجريبي', 'Demo login failed'));
      }
    } catch (err) {
      setError(t('تعذر الاتصال بالخادم', 'Could not connect to server'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
    const body = mode === 'login' ? { email, password } : { email, password, full_name: fullName };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (res.ok) {
        onLoginSuccess(data.user);
      } else {
        setError(data.error || t('حدث خطأ ما، يرجى المحاولة مرة أخرى', 'Something went wrong, please try again'));
      }
    } catch (err) {
      setError(t('تعذر الاتصال بالخادم', 'Could not connect to server'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-brand-cream/10">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full space-y-8 bg-white p-10 rounded-[2.5rem] shadow-xl border border-gray-100"
      >
        <div className="text-center">
          <button 
            onClick={onBack}
            className="mb-6 flex items-center gap-2 text-gray-400 hover:text-brand-green transition-colors text-sm font-bold group"
          >
            {lang === 'ar' ? <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" /> : <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />}
            {t('العودة للتسوق', 'Back to Shopping')}
          </button>
          <h2 className="text-3xl font-black text-brand-black tracking-tight mb-2">
            {mode === 'login' ? t('تسجيل الدخول', 'Welcome Back') : t('إنشاء حساب جديد', 'Create Account')}
          </h2>
          <p className="text-gray-500 font-medium text-sm">
            {mode === 'login' 
              ? t('اكتشف أفضل المنتجات الإماراتية الأصيلة', 'Discover the best authentic Emirati products')
              : t('انضم لمجتمع بيت سالم وادعم الحرفيين المحليين', 'Join Bayt Salem community and support local artisans')}
          </p>
        </div>

        <div className="mt-8 space-y-3">
          <button 
            onClick={handleDemoLogin}
            className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-brand-green text-white rounded-2xl font-black hover:bg-brand-black transition-all shadow-xl group active:scale-[0.98]"
          >
            <Lock className="w-5 h-5" />
            {t('الدخول بالحساب التجريبي (للمستثمرين)', 'Investor Demo Account Login')}
          </button>

          <button 
            onClick={onBack}
            className="w-full flex items-center justify-center gap-3 px-6 py-4 border-2 border-gray-100 rounded-2xl font-bold text-gray-700 hover:bg-gray-50 hover:border-brand-gold transition-all active:scale-[0.98]"
          >
            {t('المتابعة كضيف', 'Continue as Guest')}
          </button>

          <button 
            onClick={() => handleSocialLogin('google')}
            className="w-full flex items-center justify-center gap-3 px-6 py-4 border-2 border-gray-100 rounded-2xl font-bold text-gray-700 hover:bg-gray-50 hover:border-brand-gold transition-all active:scale-[0.98]"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
            {t('تسجيل الدخول عبر Google', 'Sign in with Google')}
          </button>
        </div>

        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-100"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-gray-400 font-bold uppercase tracking-widest">{t('أو', 'OR')}</span>
          </div>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          {error && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm font-bold flex items-center gap-3"
            >
              <AlertCircle size={18} />
              {error}
            </motion.div>
          )}

          <div className="space-y-4">
            {mode === 'signup' && (
              <div className="relative">
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={`w-full bg-brand-cream/30 border-2 border-transparent rounded-2xl py-3.5 ${lang === 'ar' ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:outline-none focus:border-brand-gold focus:bg-white transition-all text-sm font-bold`}
                  placeholder={t('الاسم الكامل', 'Full Name')}
                />
                <Mail className={`absolute ${lang === 'ar' ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400`} size={18} />
              </div>
            )}

            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full bg-brand-cream/30 border-2 border-transparent rounded-2xl py-3.5 ${lang === 'ar' ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:outline-none focus:border-brand-gold focus:bg-white transition-all text-sm font-bold`}
                placeholder={t('البريد الإلكتروني', 'Email Address')}
              />
              <Mail className={`absolute ${lang === 'ar' ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400`} size={18} />
            </div>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full bg-brand-cream/30 border-2 border-transparent rounded-2xl py-3.5 ${lang === 'ar' ? 'pr-12 pl-12' : 'pl-12 pr-12'} focus:outline-none focus:border-brand-gold focus:bg-white transition-all text-sm font-bold`}
                placeholder={t('كلمة المرور', 'Password')}
              />
              <Lock className={`absolute ${lang === 'ar' ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400`} size={18} />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={`absolute ${lang === 'ar' ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 text-gray-400 hover:text-brand-green transition-colors`}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {mode === 'login' && (
            <div className="flex justify-end">
              <button type="button" className="text-xs font-bold text-brand-green hover:text-brand-gold transition-colors">
                {t('نسيت كلمة المرور؟', 'Forgot Password?')}
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-black text-white py-4 rounded-2xl font-black text-lg hover:bg-brand-green transition-all shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? t('جاري التحميل...', 'Processing...') : (mode === 'login' ? t('تسجيل الدخول', 'Sign In') : t('إنشاء حساب', 'Create Account'))}
          </button>
        </form>

        <div className="text-center space-y-4">
          <p className="text-sm text-gray-500 font-medium">
            {mode === 'login' ? t('ليس لديك حساب؟', "Don't have an account?") : t('لديك حساب بالفعل؟', 'Already have an account?')}
            {' '}
            <button 
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              className="text-brand-green font-black hover:text-brand-gold transition-colors"
            >
              {mode === 'login' ? t('سجل الآن', 'Sign Up') : t('سجل دخولك', 'Sign In')}
            </button>
          </p>
          
          <p className="text-[10px] text-gray-400 leading-relaxed px-4">
            {t(
              'بالمتابعة، أنت توافق على شروط الخدمة وسياسة الخصوصية الخاصة ببيت سالم.',
              'By continuing, you agree to Bayt Salem\'s Terms of Service and Privacy Policy.'
            )}
          </p>
        </div>
      </motion.div>
    </div>
  );
};
