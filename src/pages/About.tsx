import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, Shield, Cpu, Globe, Mail, Github, Check, AlertCircle, Loader2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import Toast from '../components/Toast';

export default function About() {
  const { t } = useLanguage();
  const { user, updateUserProfile } = useAuth();
  const [isActivating, setIsActivating] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const features = [
    {
      icon: Cpu,
      title: 'AI Powered',
      description: 'Utilizing state-of-the-art Gemini 3.1 Pro vision models for precise object detection and ripeness analysis.'
    },
    {
      icon: Shield,
      title: 'Privacy First',
      description: 'Your images are processed securely and are not stored permanently on our servers.'
    },
    {
      icon: Zap,
      title: 'Real-time',
      description: 'Get instant feedback on fruit quality with low-latency processing and intuitive visual guides.'
    },
    {
      icon: Globe,
      title: 'Accessible',
      description: 'Designed to work on any device, from professional QC labs to your kitchen counter.'
    }
  ];

  const [billingCycle, setBillingCycle] = React.useState<'monthly' | 'yearly'>('monthly');

  const plans = [
    {
      name: 'Basic',
      price: { monthly: '0', yearly: '0' },
      features: ['5 scans per day', 'Standard AI models', 'Community support'],
      color: 'zinc'
    },
    {
      name: 'Standard',
      price: { monthly: '5.99', yearly: '59.99' },
      features: ['50 scans per day', 'Faster processing', 'Email support'],
      color: 'emerald',
      links: {
        monthly: 'https://buy.stripe.com/eVq00kgj96VT0Bta2m8ww02',
        yearly: 'https://buy.stripe.com/00w5kE2sjgwt97Z5M68ww03'
      }
    },
    {
      name: 'Pro',
      price: { monthly: '24.99', yearly: '280' },
      features: ['Unlimited scans', 'Gemini 3.1 Pro model', 'Priority support', 'Export data'],
      color: 'emerald',
      popular: true,
      links: {
        monthly: 'https://buy.stripe.com/3cI4gA2sj0xvfwnb6q8ww01',
        yearly: 'https://buy.stripe.com/cNi4gA8QHfsp0Btb6q8ww04'
      }
    },
    {
      name: 'Premium',
      price: { monthly: '64.99', yearly: '649.99' },
      features: ['Everything in Pro', 'API access', 'Custom AI training', 'Dedicated account manager'],
      color: 'emerald',
      links: {
        monthly: 'https://buy.stripe.com/aFa28sc2T2FD5VNeiC8ww05',
        yearly: 'https://buy.stripe.com/eVqaEYd6Xeol97Z1vQ8ww06'
      }
    },
    {
      name: 'Ultra',
      price: { monthly: '128.99', yearly: '1289.99' },
      features: ['Everything in Premium', 'Unlimited API calls', 'On-premise options', '24/7 Phone support'],
      color: 'emerald',
      links: {
        monthly: 'https://buy.stripe.com/3cIeVe9UL1Bzac3cau8ww07',
        yearly: 'https://buy.stripe.com/14A3cwgj96VT6ZRfmG8ww08'
      }
    }
  ];

  const handleActivateFreePlan = async () => {
    if (!user) {
      setToast({ message: 'Please login to activate a plan', type: 'error' });
      return;
    }

    setIsActivating(true);
    try {
      await updateUserProfile({
        isSubscribed: true,
        subscriptionPlan: 'basic'
      });
      setToast({ message: 'Basic plan activated successfully!', type: 'success' });
    } catch (error) {
      console.error('Error activating free plan:', error);
      setToast({ message: 'Failed to activate plan. Please try again.', type: 'error' });
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0A0A0A] text-zinc-900 dark:text-white pt-32 pb-20 px-6 transition-colors duration-300">
      <AnimatePresence>
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </AnimatePresence>
      <div className="max-w-6xl mx-auto">
        <header className="text-center mb-20">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-20 h-20 bg-emerald-500 rounded-3xl flex items-center justify-center shadow-2xl shadow-emerald-500/20 mx-auto mb-8"
          >
            <Zap className="text-black w-10 h-10 fill-current" />
          </motion.div>
          <h1 className="text-5xl font-bold tracking-tight mb-6 text-zinc-900 dark:text-white">{t('aboutTitle')}</h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-xl max-w-2xl mx-auto leading-relaxed">
            {t('aboutSubtitle')}
          </p>
        </header>

        {user && !user.isSubscribed && user.role !== 'admin' && (
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="mb-12 p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl flex items-center gap-4 max-w-3xl mx-auto"
          >
            <div className="w-12 h-12 bg-emerald-500/20 rounded-2xl flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-6 h-6 text-emerald-500" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-emerald-500 mb-1">Subscription Required</h3>
              <p className="text-zinc-500 dark:text-zinc-400">
                To access all features of RipeScan, please select a subscription plan below.
              </p>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-20">
          {features.map((feature, idx) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-zinc-100 dark:bg-zinc-900/30 border border-zinc-200 dark:border-white/5 p-8 rounded-3xl backdrop-blur-sm transition-colors duration-300"
            >
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6">
                <feature.icon className="w-6 h-6 text-emerald-500" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-zinc-900 dark:text-white">{feature.title}</h3>
              <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>

        <section className="mb-32">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">{t('aboutPricingTitle')}</h2>
            <p className="text-zinc-500 dark:text-zinc-400 mb-8">{t('aboutPricingSubtitle')}</p>
            
            {/* Billing Toggle */}
            <div className="flex items-center justify-center gap-4">
              <span className={`text-sm font-bold ${billingCycle === 'monthly' ? 'text-emerald-500' : 'text-zinc-500'}`}>
                {t('aboutMonthly')}
              </span>
              <button
                onClick={() => setBillingCycle(prev => prev === 'monthly' ? 'yearly' : 'monthly')}
                className="w-14 h-7 bg-zinc-200 dark:bg-zinc-800 rounded-full relative p-1 transition-colors duration-300"
              >
                <motion.div
                  animate={{ x: billingCycle === 'monthly' ? 0 : 28 }}
                  className="w-5 h-5 bg-emerald-500 rounded-full shadow-lg"
                />
              </button>
              <span className={`text-sm font-bold ${billingCycle === 'yearly' ? 'text-emerald-500' : 'text-zinc-500'}`}>
                {t('aboutYearly')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {plans.map((plan, idx) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className={`relative p-8 rounded-[32px] border transition-all duration-300 flex flex-col ${
                  plan.popular 
                    ? 'bg-emerald-500 text-black border-emerald-500 shadow-xl shadow-emerald-500/20 scale-105 z-10' 
                    : 'bg-zinc-100 dark:bg-zinc-900/30 border-zinc-200 dark:border-white/5 text-zinc-900 dark:text-white'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-zinc-900 text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                    {t('aboutMostPopular')}
                  </div>
                )}
                <div className="mb-8">
                  <h3 className={`text-xl font-bold mb-2 ${plan.popular ? 'text-black' : ''}`}>{plan.name}</h3>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black">${plan.price[billingCycle]}</span>
                    <span className={`text-sm ${plan.popular ? 'text-black/60' : 'text-zinc-500'}`}>
                      {billingCycle === 'monthly' ? t('aboutPerMonth') : t('aboutPerYear')}
                    </span>
                  </div>
                </div>
                <ul className="space-y-4 mb-8 flex-grow">
                  {plan.features.map(feature => (
                    <li key={feature} className="flex items-start gap-3 text-sm">
                      <Check className={`w-4 h-4 mt-0.5 shrink-0 ${plan.popular ? 'text-black' : 'text-emerald-500'}`} />
                      <span className={plan.popular ? 'text-black/80' : 'text-zinc-600 dark:text-zinc-400'}>{feature}</span>
                    </li>
                  ))}
                </ul>
                {plan.links ? (
                  <a
                    href={plan.links[billingCycle]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full py-4 rounded-2xl font-bold text-center transition-all ${
                      plan.popular 
                        ? 'bg-zinc-900 text-white hover:bg-zinc-800' 
                        : 'bg-emerald-500 text-black hover:bg-emerald-600'
                    }`}
                  >
                    {t('aboutGetStarted')}
                  </a>
                ) : (
                  <button 
                    onClick={handleActivateFreePlan}
                    disabled={isActivating || (user?.isSubscribed && user?.subscriptionPlan === 'basic')}
                    className={`w-full py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 ${
                      plan.popular 
                        ? 'bg-zinc-900 text-white hover:bg-zinc-800' 
                        : 'bg-emerald-500 text-black hover:bg-emerald-600'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {isActivating ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      user?.isSubscribed && user?.subscriptionPlan === 'basic' ? 'Current Plan' : t('aboutGetStarted')
                    )}
                  </button>
                )}
              </motion.div>
            ))}
          </div>
        </section>

        <section className="bg-emerald-500 rounded-[40px] p-12 text-black text-center relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-3xl font-black mb-4 uppercase tracking-tight">{t('aboutReady')}</h2>
            <div className="text-black/70 font-medium mb-8 max-w-2xl mx-auto space-y-4">
              <p>
                SMART AI SOLUTION build data transforms industries with cutting-edge AI solutions, from data collection to advanced model solution,
              </p>
              <p>
                Innovative AI Solutions. With expertise in computer vision, natural language processing, and statistical modeling, we create cutting-edge solutions
              </p>
            </div>
            <div className="flex items-center justify-center gap-4">
              <button className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-8 py-4 rounded-2xl font-bold hover:scale-105 transition-transform">
                {t('aboutContact')}
              </button>
              <button className="bg-white/20 backdrop-blur-md text-black px-8 py-4 rounded-2xl font-bold hover:bg-white/30 transition-all">
                {t('aboutDocs')}
              </button>
            </div>
          </div>
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/5 blur-3xl rounded-full translate-y-1/2 -translate-x-1/2" />
        </section>

        <footer className="mt-20 pt-12 border-t border-zinc-200 dark:border-white/5 flex flex-col md:flex-row items-center justify-between gap-8 transition-colors duration-300">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-emerald-500 fill-current" />
            <span className="font-bold text-zinc-900 dark:text-white">RipeScan AI</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#" className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"><Mail className="w-5 h-5" /></a>
            <a href="#" className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"><Github className="w-5 h-5" /></a>
          </div>
          <p className="text-zinc-600 dark:text-zinc-500 text-sm">
            Advanced create power by SMART AI SOLUTION
          </p>
        </footer>
      </div>
    </div>
  );
}
