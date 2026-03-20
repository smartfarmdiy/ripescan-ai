import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { CheckCircle, ArrowRight, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

export default function PaymentSuccess() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isUpdating, setIsUpdating] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const updateSubscription = async () => {
      if (!user || !db) {
        setIsUpdating(false);
        return;
      }

      const params = new URLSearchParams(location.search);
      const plan = params.get('plan') || 'pro';

      try {
        const userDocRef = doc(db, 'users', user.uid);
        await updateDoc(userDocRef, {
          isSubscribed: true,
          subscriptionPlan: plan,
          updatedAt: new Date().toISOString()
        });
        setIsUpdating(false);
      } catch (err) {
        console.error("Error updating subscription status:", err);
        setError("Failed to update subscription status. Please contact support.");
        setIsUpdating(false);
      }
    };

    updateSubscription();
  }, [user, location.search]);

  if (isUpdating) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">Verifying Payment...</h1>
        <p className="text-gray-400">Please wait while we update your account.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center p-4">
        <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
          <CheckCircle className="w-8 h-8 text-red-500" />
        </div>
        <h1 className="text-3xl font-bold text-white mb-4 text-center">Something went wrong</h1>
        <p className="text-gray-400 text-center mb-8 max-w-md">
          {error}
        </p>
        <button
          onClick={() => navigate('/about')}
          className="px-8 py-3 bg-emerald-500 text-white rounded-xl font-semibold hover:bg-emerald-600 transition-colors"
        >
          Back to Plans
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mb-6"
      >
        <CheckCircle className="w-8 h-8 text-emerald-500" />
      </motion.div>
      
      <motion.h1
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="text-3xl font-bold text-white mb-4 text-center"
      >
        Payment Successful!
      </motion.h1>
      
      <motion.p
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-gray-400 text-center mb-8 max-w-md"
      >
        Thank you for subscribing to RipeScan. Your account has been upgraded and you now have full access to all features.
      </motion.p>
      
      <motion.button
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        onClick={() => navigate('/')}
        className="group flex items-center gap-2 px-8 py-3 bg-emerald-500 text-white rounded-xl font-semibold hover:bg-emerald-600 transition-colors"
      >
        Start Using RipeScan
        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
      </motion.button>
    </div>
  );
}
