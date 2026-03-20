import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  User, 
  Mail, 
  Settings, 
  Bell, 
  Shield, 
  Database, 
  LogOut, 
  Save,
  Camera,
  Eye,
  MapPin,
  Phone,
  Briefcase,
  FileText,
  CheckCircle2,
  AlertCircle,
  Globe,
  Twitter,
  Calendar,
  BarChart3,
  Zap,
  Award
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useHistory } from '../contexts/HistoryContext';
import ConfirmationModal from '../components/ConfirmationModal';

export default function Profile() {
  const { t } = useLanguage();
  const { user, logout, updateUserProfile, changePassword, deleteAccount } = useAuth();
  const { history, clearHistory } = useHistory();
  
  const [activeTab, setActiveTab] = useState<'personal' | 'stats' | 'security' | 'privacy' | 'subscription'>('personal');
  
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [location, setLocation] = useState(user?.location || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [occupation, setOccupation] = useState(user?.occupation || '');
  const [website, setWebsite] = useState(user?.website || '');
  const [twitter, setTwitter] = useState(user?.twitter || '');
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  
  const [preferences, setPreferences] = useState(user?.preferences || {
    showMasks: true,
    notifications: true,
    highPrecision: false,
    autoSave: true
  });

  const [isUploading, setIsUploading] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Calculate statistics
  const stats = useMemo(() => {
    const totalScans = history.length;
    const totalFruits = history.reduce((acc, item) => acc + item.results.length, 0);
    
    const fruitCounts: Record<string, number> = {};
    history.forEach(item => {
      item.results.forEach(res => {
        fruitCounts[res.fruit] = (fruitCounts[res.fruit] || 0) + 1;
      });
    });
    
    const topFruit = Object.entries(fruitCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
    
    return { totalScans, totalFruits, topFruit };
  }, [history]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setBio(user.bio || '');
      setLocation(user.location || '');
      setPhone(user.phone || '');
      setOccupation(user.occupation || '');
      setWebsite(user.website || '');
      setTwitter(user.twitter || '');
      if (user.preferences) {
        setPreferences(user.preferences);
      }
    }
  }, [user]);

  const handleSave = async () => {
    setIsSaving(true);
    setMessage(null);
    try {
      await updateUserProfile({
        name,
        bio,
        location,
        phone,
        occupation,
        website,
        twitter
      });
      setMessage({ type: 'success', text: t('profileSuccess') });
    } catch (error) {
      setMessage({ type: 'error', text: t('profileError') });
    } finally {
      setIsSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: t('profileSecurityPasswordMismatch') });
      return;
    }

    setIsSaving(true);
    setMessage(null);
    try {
      await changePassword(newPassword);
      setMessage({ type: 'success', text: t('profileSecurityPasswordSuccess') });
      setNewPassword('');
      setConfirmPassword('');
      setCurrentPassword('');
    } catch (error) {
      setMessage({ type: 'error', text: t('profileSecurityPasswordError') });
    } finally {
      setIsSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await clearHistory();
      await deleteAccount();
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to delete account' });
    }
  };

  const handleExportData = () => {
    const data = {
      profile: user,
      history: history,
      preferences: preferences,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ripescan_data_${new Date().getTime()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const togglePreference = async (key: keyof typeof preferences) => {
    const newPreferences = { ...preferences, [key]: !preferences[key] };
    setPreferences(newPreferences);
    
    try {
      await updateUserProfile({ preferences: newPreferences });
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error("Failed to update preferences:", error);
      }
      // Revert on error
      setPreferences(preferences);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (limit to 500KB for base64 in Firestore)
    if (file.size > 512 * 1024) {
      setMessage({ type: 'error', text: 'Image too large (max 500KB)' });
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        await updateUserProfile({ avatarUrl: base64String });
        setMessage({ type: 'success', text: 'Avatar updated' });
      } catch (error) {
        setMessage({ type: 'error', text: 'Failed to upload avatar' });
      } finally {
        setIsUploading(false);
        setTimeout(() => setMessage(null), 3000);
      }
    };
    reader.readAsDataURL(file);
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0A0A0A] text-zinc-900 dark:text-white pt-32 pb-20 px-6 transition-colors duration-300">
      <div className="max-w-5xl mx-auto">
        <header className="mb-12">
          <h1 className="text-4xl font-black tracking-tight mb-2 text-zinc-900 dark:text-white">{t('profileTitle')}</h1>
          <p className="text-zinc-500 dark:text-zinc-400">{t('profileSubtitle')}</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-6 backdrop-blur-xl transition-colors duration-300 sticky top-32">
              <div className="flex flex-col items-center text-center mb-6">
                <div className="w-24 h-24 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center mb-4 relative group overflow-hidden">
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name || ''} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <User className="w-12 h-12 text-emerald-500" />
                  )}
                  <label className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer">
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={handleAvatarUpload}
                      disabled={isUploading}
                    />
                    {isUploading ? (
                      <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Camera className="w-6 h-6 text-white" />
                    )}
                  </label>
                </div>
                <h2 className="text-xl font-bold text-zinc-900 dark:text-white">{user?.name}</h2>
                <p className="text-zinc-500 dark:text-zinc-400 text-sm">{user?.email}</p>
                
                <div className="flex flex-wrap justify-center gap-2 mt-3">
                  {user?.occupation && (
                    <span className="px-3 py-1 bg-emerald-500/10 text-emerald-500 text-[10px] font-black uppercase tracking-widest rounded-full">
                      {user.occupation}
                    </span>
                  )}
                  <span className="px-3 py-1 bg-blue-500/10 text-blue-500 text-[10px] font-black uppercase tracking-widest rounded-full">
                    {user?.role}
                  </span>
                </div>

                <div className="mt-6 flex items-center gap-2 text-zinc-500 dark:text-zinc-400 text-xs">
                  <Calendar className="w-3 h-3" />
                  {t('profileMemberSince')}: {formatDate(user?.createdAt)}
                </div>
              </div>

              <div className="space-y-1">
                <button 
                  onClick={() => setActiveTab('personal')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                    activeTab === 'personal' ? 'bg-emerald-500/10 text-emerald-500' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-white/5'
                  }`}
                >
                  <User className="w-4 h-4" />
                  {t('profilePersonal')}
                </button>
                <button 
                  onClick={() => setActiveTab('stats')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                    activeTab === 'stats' ? 'bg-emerald-500/10 text-emerald-500' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-white/5'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  {t('profileStats')}
                </button>
                <button 
                  onClick={() => setActiveTab('subscription')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                    activeTab === 'subscription' ? 'bg-emerald-500/10 text-emerald-500' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-white/5'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  Subscription
                </button>
                <button 
                  onClick={() => setActiveTab('security')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                    activeTab === 'security' ? 'bg-emerald-500/10 text-emerald-500' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-white/5'
                  }`}
                >
                  <Shield className="w-4 h-4" />
                  {t('profileSecurity')}
                </button>
                <button 
                  onClick={() => setActiveTab('privacy')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                    activeTab === 'privacy' ? 'bg-emerald-500/10 text-emerald-500' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-white/5'
                  }`}
                >
                  <Database className="w-4 h-4" />
                  {t('profilePrivacy')}
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-zinc-200 dark:border-white/5">
                <button 
                  onClick={logout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-rose-500 hover:bg-rose-500/5 rounded-xl text-sm font-bold transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  {t('profileSignOut')}
                </button>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-8 space-y-6">
            {/* Status Message */}
            {message && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-2xl flex items-center gap-3 ${
                  message.type === 'success' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                }`}
              >
                {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                <p className="text-sm font-bold">{message.text}</p>
              </motion.div>
            )}

            {activeTab === 'personal' && (
              <>
                {/* Profile Form */}
                <section className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl transition-colors duration-300">
                  <h3 className="text-lg font-bold mb-8 flex items-center gap-2 text-zinc-900 dark:text-white">
                    <Settings className="w-5 h-5 text-emerald-500" />
                    {t('profilePersonal')}
                  </h3>
                  
                  <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">
                          {t('profileName')}
                        </label>
                        <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <User className="h-4 w-4 text-zinc-600 group-focus-within:text-emerald-500 transition-colors" />
                          </div>
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="block w-full pl-11 pr-4 py-3 bg-white dark:bg-black/40 border border-zinc-200 dark:border-white/5 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all text-sm"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">
                          {t('profileEmail')}
                        </label>
                        <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Mail className="h-4 w-4 text-zinc-600 group-focus-within:text-emerald-500 transition-colors" />
                          </div>
                          <input
                            type="email"
                            value={email}
                            readOnly
                            className="block w-full pl-11 pr-4 py-3 bg-zinc-200/50 dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-xl text-zinc-500 dark:text-zinc-500 cursor-not-allowed text-sm"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">
                          {t('profileOccupation')}
                        </label>
                        <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Briefcase className="h-4 w-4 text-zinc-600 group-focus-within:text-emerald-500 transition-colors" />
                          </div>
                          <input
                            type="text"
                            value={occupation}
                            onChange={(e) => setOccupation(e.target.value)}
                            placeholder={t('profileOccupationPlaceholder')}
                            className="block w-full pl-11 pr-4 py-3 bg-white dark:bg-black/40 border border-zinc-200 dark:border-white/5 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all text-sm"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">
                          {t('profilePhone')}
                        </label>
                        <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Phone className="h-4 w-4 text-zinc-600 group-focus-within:text-emerald-500 transition-colors" />
                          </div>
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder={t('profilePhonePlaceholder')}
                            className="block w-full pl-11 pr-4 py-3 bg-white dark:bg-black/40 border border-zinc-200 dark:border-white/5 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all text-sm"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">
                          {t('profileWebsite')}
                        </label>
                        <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Globe className="h-4 w-4 text-zinc-600 group-focus-within:text-emerald-500 transition-colors" />
                          </div>
                          <input
                            type="url"
                            value={website}
                            onChange={(e) => setWebsite(e.target.value)}
                            placeholder={t('profileWebsitePlaceholder')}
                            className="block w-full pl-11 pr-4 py-3 bg-white dark:bg-black/40 border border-zinc-200 dark:border-white/5 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all text-sm"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">
                          {t('profileTwitter')}
                        </label>
                        <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Twitter className="h-4 w-4 text-zinc-600 group-focus-within:text-emerald-500 transition-colors" />
                          </div>
                          <input
                            type="text"
                            value={twitter}
                            onChange={(e) => setTwitter(e.target.value)}
                            placeholder={t('profileTwitterPlaceholder')}
                            className="block w-full pl-11 pr-4 py-3 bg-white dark:bg-black/40 border border-zinc-200 dark:border-white/5 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all text-sm"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">
                        {t('profileLocation')}
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                          <MapPin className="h-4 w-4 text-zinc-600 group-focus-within:text-emerald-500 transition-colors" />
                        </div>
                        <input
                          type="text"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder={t('profileLocationPlaceholder')}
                          className="block w-full pl-11 pr-4 py-3 bg-white dark:bg-black/40 border border-zinc-200 dark:border-white/5 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">
                        {t('profileBio')}
                      </label>
                      <div className="relative group">
                        <div className="absolute top-3 left-4 pointer-events-none">
                          <FileText className="h-4 w-4 text-zinc-600 group-focus-within:text-emerald-500 transition-colors" />
                        </div>
                        <textarea
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          placeholder={t('profileBioPlaceholder')}
                          rows={4}
                          className="block w-full pl-11 pr-4 py-3 bg-white dark:bg-black/40 border border-zinc-200 dark:border-white/5 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all text-sm resize-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-4">
                      <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="flex items-center gap-2 px-8 py-4 bg-emerald-500 text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 active:scale-95 transition-all shadow-xl shadow-emerald-500/20 disabled:opacity-50"
                      >
                        {isSaving ? (
                          <>
                            <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                            {t('profileSaving')}
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4" />
                            {t('profileSave')}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </section>

                {/* Preferences */}
                <section className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl transition-colors duration-300">
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-zinc-900 dark:text-white">
                    <Eye className="w-5 h-5 text-blue-500" />
                    {t('profilePreferences')}
                  </h3>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                      <div>
                        <h4 className="text-sm font-bold mb-1 text-zinc-900 dark:text-white">Show Segmentation Masks</h4>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">Display detailed fruit shapes in the scanner.</p>
                      </div>
                      <button 
                        onClick={() => togglePreference('showMasks')}
                        className={`w-12 h-6 rounded-full transition-colors relative ${preferences.showMasks ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${preferences.showMasks ? 'left-7' : 'left-1'}`} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                      <div>
                        <h4 className="text-sm font-bold mb-1 text-zinc-900 dark:text-white">Push Notifications</h4>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">Receive alerts about batch quality issues.</p>
                      </div>
                      <button 
                        onClick={() => togglePreference('notifications')}
                        className={`w-12 h-6 rounded-full transition-colors relative ${preferences.notifications ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${preferences.notifications ? 'left-7' : 'left-1'}`} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                      <div>
                        <h4 className="text-sm font-bold mb-1 text-zinc-900 dark:text-white">High Precision Mode</h4>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">Use more advanced AI models for analysis (higher latency).</p>
                      </div>
                      <button 
                        onClick={() => togglePreference('highPrecision')}
                        className={`w-12 h-6 rounded-full transition-colors relative ${preferences.highPrecision ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${preferences.highPrecision ? 'left-7' : 'left-1'}`} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                      <div>
                        <h4 className="text-sm font-bold mb-1 text-zinc-900 dark:text-white">Auto-Save Reports</h4>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">Automatically save every scan to your history.</p>
                      </div>
                      <button 
                        onClick={() => togglePreference('autoSave')}
                        className={`w-12 h-6 rounded-full transition-colors relative ${preferences.autoSave ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${preferences.autoSave ? 'left-7' : 'left-1'}`} />
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}

            {activeTab === 'stats' && (
              <section className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl">
                <h3 className="text-lg font-bold mb-8 flex items-center gap-2 text-zinc-900 dark:text-white">
                  <BarChart3 className="w-5 h-5 text-amber-500" />
                  {t('profileStats')}
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-6 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">{t('profileTotalScans')}</p>
                    <p className="text-3xl font-black text-zinc-900 dark:text-white">{stats.totalScans}</p>
                  </div>
                  <div className="p-6 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">{t('profileTotalFruits')}</p>
                    <p className="text-3xl font-black text-zinc-900 dark:text-white">{stats.totalFruits}</p>
                  </div>
                  <div className="p-6 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">{t('profileTopFruit')}</p>
                    <p className="text-3xl font-black text-zinc-900 dark:text-white">{stats.topFruit}</p>
                  </div>
                  <div className="p-6 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">Avg. Quality Score</p>
                    <p className="text-3xl font-black text-zinc-900 dark:text-white">
                      {history.length > 0 
                        ? (history.reduce((acc, h) => acc + (h.results[0]?.confidence || 0), 0) / history.length * 100).toFixed(1)
                        : '0.0'
                      }
                    </p>
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'subscription' && (
              <section className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl">
                <h3 className="text-lg font-bold mb-8 flex items-center gap-2 text-zinc-900 dark:text-white">
                  <Zap className="w-5 h-5 text-emerald-500" />
                  Subscription Status
                </h3>
                
                <div className="space-y-6">
                  <div className="p-8 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-3xl">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">Current Plan</p>
                        <h4 className="text-2xl font-black text-emerald-500 uppercase tracking-tight">
                          {user?.subscriptionPlan || 'Free'}
                        </h4>
                      </div>
                      <div className={`px-4 py-2 rounded-xl text-xs font-bold ${user?.isSubscribed ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                        {user?.isSubscribed ? 'Active' : 'Inactive'}
                      </div>
                    </div>
                    
                    {!user?.isSubscribed && (
                      <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl mb-6">
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">
                          You are currently on the free plan. Upgrade to access unlimited scans and advanced AI features.
                        </p>
                      </div>
                    )}
                    
                    <button
                      onClick={() => window.location.href = '/about'}
                      className="w-full py-4 bg-emerald-500 text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-emerald-500/20"
                    >
                      {user?.isSubscribed ? 'Change Plan' : 'Upgrade Now'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-6 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                      <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">Billing Cycle</p>
                      <p className="text-lg font-bold text-zinc-900 dark:text-white">Monthly</p>
                    </div>
                    <div className="p-6 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                      <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">Next Payment</p>
                      <p className="text-lg font-bold text-zinc-900 dark:text-white">N/A</p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'security' && (
              <section className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl">
                <h3 className="text-lg font-bold mb-8 flex items-center gap-2 text-zinc-900 dark:text-white">
                  <Shield className="w-5 h-5 text-rose-500" />
                  {t('profileSecurity')}
                </h3>

                <div className="space-y-8">
                  <div className="p-6 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <h4 className="text-sm font-bold text-zinc-900 dark:text-white">{t('profileSecurityPassword')}</h4>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('profileSecurityPasswordDesc')}</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">
                          {t('profileSecurityNewPassword')}
                        </label>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="block w-full px-4 py-3 bg-white dark:bg-black/40 border border-zinc-200 dark:border-white/5 rounded-xl text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500/50 transition-all text-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1">
                          {t('profileSecurityConfirmPassword')}
                        </label>
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="block w-full px-4 py-3 bg-white dark:bg-black/40 border border-zinc-200 dark:border-white/5 rounded-xl text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500/50 transition-all text-sm"
                        />
                      </div>
                      <div className="flex justify-end pt-2">
                        <button
                          onClick={handleChangePassword}
                          disabled={isSaving || !newPassword || !confirmPassword}
                          className="px-6 py-3 bg-rose-500 text-white rounded-xl font-bold text-xs hover:bg-rose-600 transition-all disabled:opacity-50"
                        >
                          {t('profileSecurityChangePasswordBtn')}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-zinc-900 dark:text-white">{t('profileSecurityTwoFactor')}</h4>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('profileSecurityTwoFactorDesc')}</p>
                      </div>
                      <span className="px-3 py-1 bg-zinc-200 dark:bg-zinc-800 text-zinc-500 text-[10px] font-bold uppercase tracking-widest rounded-full">
                        Coming Soon
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'privacy' && (
              <section className="bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 backdrop-blur-xl">
                <h3 className="text-lg font-bold mb-8 flex items-center gap-2 text-zinc-900 dark:text-white">
                  <Database className="w-5 h-5 text-blue-500" />
                  {t('profilePrivacy')}
                </h3>

                <div className="space-y-6">
                  <div className="p-6 bg-white dark:bg-black/20 border border-zinc-200 dark:border-white/5 rounded-2xl">
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white mb-1">{t('profilePrivacyDataExport')}</h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">{t('profilePrivacyDataExportDesc')}</p>
                    <button 
                      onClick={handleExportData}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 text-blue-500 border border-blue-500/20 rounded-xl text-xs font-bold hover:bg-blue-500/20 transition-all"
                    >
                      <Database className="w-4 h-4" />
                      {t('profilePrivacyExportBtn')}
                    </button>
                  </div>

                  <div className="p-6 bg-rose-500/5 border border-rose-500/20 rounded-2xl">
                    <h4 className="text-sm font-bold text-rose-500 mb-1">{t('profilePrivacyDeleteAccount')}</h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">{t('profilePrivacyDeleteAccountDesc')}</p>
                    <button 
                      onClick={() => setIsDeleteModalOpen(true)}
                      className="px-4 py-2 bg-rose-500 text-white rounded-xl text-xs font-bold hover:bg-rose-600 transition-all"
                    >
                      {t('profilePrivacyDeleteBtn')}
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteAccount}
        title={t('profilePrivacyDeleteAccount')}
        message={t('profilePrivacyDeleteConfirm')}
        confirmLabel={t('profilePrivacyDeleteBtn')}
        cancelLabel={t('commonCancel') || 'Cancel'}
        variant="danger"
      />
    </div>
  );
}
