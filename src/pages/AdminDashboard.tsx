import React, { useState, useEffect, useCallback } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, getDocs, doc, updateDoc, orderBy } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Users, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Shield, 
  User as UserIcon,
  Search,
  Filter,
  RefreshCw,
  AlertTriangle,
  HelpCircle,
  ExternalLink,
  BookOpen,
  FileText,
  Copy,
  Terminal,
  Code
} from 'lucide-react';
import ConfirmationModal from '../components/ConfirmationModal';
import Toast, { ToastType } from '../components/Toast';
import { useLanguage } from '../contexts/LanguageContext';

interface UserData {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'user';
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number | string | any;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  
  // Modal & Toast state
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    variant: 'danger' | 'warning' | 'info';
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    variant: 'info'
  });

  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    setToast({ message, type });
  }, []);

  const fetchUsers = useCallback(async (retryCount = 0) => {
    if (!db) {
      return;
    }
    
    if (!user || user.role !== 'admin') {
      if (retryCount < 5) {
        setTimeout(() => fetchUsers(retryCount + 1), 1000);
      } else {
        setIsLoading(false);
      }
      return;
    }

    if (retryCount === 0) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const usersData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as UserData[];
      setUsers(usersData);
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      if (process.env.NODE_ENV === 'development') {
        console.error(`Admin Dashboard fetch error (attempt ${retryCount + 1}):`, err);
      }
      if (err.code === 'permission-denied') {
        if (retryCount < 3) {
          setTimeout(() => fetchUsers(retryCount + 1), 2000);
          return;
        }
        setError(t('profilePermissionDenied'));
      } else {
        setError(err.message || t('profileUnexpectedError'));
      }
      handleFirestoreError(error, OperationType.LIST, 'users');
    } finally {
      setIsLoading(false);
    }
  }, [user, t]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleUpdateStatus = async (userId: string, newStatus: 'approved' | 'rejected') => {
    setUpdatingUserId(userId);
    try {
      await updateDoc(doc(db, 'users', userId), {
        status: newStatus
      });
      await fetchUsers();
      showToast(`User status updated to ${newStatus}`, 'success');
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      if (process.env.NODE_ENV === 'development') {
        console.error("Error updating user status:", err);
      }
      if (err.code === 'permission-denied') {
        showToast(t('profilePermissionDenied'), "error");
      } else {
        showToast(`Failed to update status: ${err.message || t('profileUnexpectedError')}`, "error");
      }
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
    } finally {
      setUpdatingUserId(null);
    }
  };

  const executeRoleUpdate = async (userId: string, newRole: 'admin' | 'user') => {
    setUpdatingUserId(userId);
    try {
      await updateDoc(doc(db, 'users', userId), {
        role: newRole
      });
      await fetchUsers();
      showToast(`User role updated to ${newRole}`, 'success');
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      if (process.env.NODE_ENV === 'development') {
        console.error("Error updating user role:", err);
      }
      if (err.code === 'permission-denied') {
        showToast(t('profilePermissionDenied'), "error");
      } else {
        showToast(`Failed to update role: ${err.message || t('profileUnexpectedError')}`, "error");
      }
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleUpdateRole = (userId: string, newRole: 'admin' | 'user') => {
    if (newRole === 'admin') {
      setModalConfig({
        isOpen: true,
        title: 'Promote to Admin',
        message: 'Are you sure you want to promote this user to Admin? They will have full access to manage other users.',
        onConfirm: () => executeRoleUpdate(userId, newRole),
        variant: 'warning'
      });
    } else {
      executeRoleUpdate(userId, newRole);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) || 
      user.displayName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || user.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (error === 'permission-denied') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-[2.5rem] overflow-hidden shadow-xl shadow-red-500/5"
        >
          <div className="bg-red-500 p-8 text-white text-center">
            <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-3xl flex items-center justify-center mx-auto mb-6">
              <Shield className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-2">Access Restricted</h2>
            <p className="text-red-100 max-w-md mx-auto">
              We couldn't verify your administrative privileges. This is usually a configuration issue that can be fixed in a few steps.
            </p>
          </div>

          <div className="p-8 md:p-12">
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  Possible Reasons
                </h3>
                <div className="space-y-4">
                  <div className="flex gap-4 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl border border-zinc-100 dark:border-zinc-800">
                    <div className="w-10 h-10 bg-white dark:bg-zinc-800 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                      <UserIcon className="w-5 h-5 text-zinc-500" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-zinc-900 dark:text-white">Incorrect User Role</h4>
                      <p className="text-xs text-zinc-500 mt-1">Your account might be registered as a standard 'user' instead of 'admin'.</p>
                    </div>
                  </div>
                  <div className="flex gap-4 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl border border-zinc-100 dark:border-zinc-800">
                    <div className="w-10 h-10 bg-white dark:bg-zinc-800 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                      <Shield className="w-5 h-5 text-zinc-500" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-zinc-900 dark:text-white">Firestore Security Rules</h4>
                      <p className="text-xs text-zinc-500 mt-1">The rules in your <code className="text-emerald-500">firestore.rules</code> file might not be granting read access to the 'users' collection for your account.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <h3 className="text-xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-emerald-500" />
                  Troubleshooting Steps
                </h3>
                <ul className="space-y-4">
                  <li className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400">
                    <div className="w-5 h-5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">1</div>
                    <span>Verify you are logged in as <code className="text-emerald-500 font-mono">jatuphonplo@gmail.com</code>.</span>
                  </li>
                  <li className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400">
                    <div className="w-5 h-5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">2</div>
                    <span>Check your document in the <code className="text-emerald-500 font-mono">users</code> collection in Firebase Console. Ensure <code className="text-emerald-500 font-mono">role</code> is set to <code className="text-emerald-500 font-mono">"admin"</code>.</span>
                  </li>
                  <li className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400">
                    <div className="w-5 h-5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">3</div>
                    <span>Ensure your <code className="text-emerald-500 font-mono">firestore.rules</code> allows <code className="text-emerald-500 font-mono">read</code> and <code className="text-emerald-500 font-mono">list</code> operations for admin users.</span>
                  </li>
                </ul>

                <div className="mt-8 p-4 bg-zinc-900 rounded-2xl border border-zinc-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Code className="w-3 h-3" />
                      Recommended Rules Snippet
                    </span>
                  </div>
                  <pre className="text-[11px] text-emerald-500/90 font-mono leading-relaxed overflow-x-auto">
{`match /users/{userId} {
  allow read, list: if request.auth != null && 
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
  allow write: if request.auth != null && 
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
}`}
                  </pre>
                </div>
              </div>
            </div>

            <div className="mb-12 p-6 bg-zinc-50 dark:bg-zinc-800/30 rounded-3xl border border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-zinc-400" />
                  Current Session Info
                </h3>
                <button 
                  onClick={() => {
                    const info = `UID: ${user?.uid}\nEmail: ${user?.email}\nRole: ${user?.role}\nStatus: ${user?.status}`;
                    navigator.clipboard.writeText(info);
                    showToast("Session info copied to clipboard!", "success");
                  }}
                  className="text-[10px] font-bold text-emerald-500 hover:text-emerald-600 flex items-center gap-1 transition-colors"
                >
                  <Copy className="w-3 h-3" />
                  Copy Info
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <span className="block text-[10px] text-zinc-400 uppercase tracking-wider mb-1">User ID</span>
                  <span className="block text-xs font-mono text-zinc-600 dark:text-zinc-300 truncate">{user?.uid || 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-400 uppercase tracking-wider mb-1">Email</span>
                  <span className="block text-xs font-mono text-zinc-600 dark:text-zinc-300 truncate">{user?.email || 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-400 uppercase tracking-wider mb-1">Role</span>
                  <span className="block text-xs font-mono text-zinc-600 dark:text-zinc-300 capitalize">{user?.role || 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-400 uppercase tracking-wider mb-1">Status</span>
                  <span className="block text-xs font-mono text-zinc-600 dark:text-zinc-300 capitalize">{user?.status || 'N/A'}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 border-t border-zinc-100 dark:border-zinc-800 pt-12">
              <button
                onClick={() => fetchUsers()}
                className="w-full sm:w-auto px-8 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
              >
                <RefreshCw className="w-5 h-5" />
                Retry Fetching Data
              </button>
              <a
                href="https://firebase.google.com/docs/rules/rules-and-auth"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-8 py-4 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white rounded-2xl font-bold flex items-center justify-center gap-2 transition-all"
              >
                <BookOpen className="w-5 h-5" />
                Rules Documentation
              </a>
              <a
                href="https://console.firebase.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-8 py-4 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all"
              >
                <ExternalLink className="w-5 h-5" />
                Firebase Console
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-red-500/10 border border-red-500/20 rounded-[2.5rem] p-12 text-center relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-4">
            <button 
              onClick={() => {
                navigator.clipboard.writeText(error);
                showToast("Error copied to clipboard!", "info");
              }}
              className="p-2 bg-white/5 hover:bg-white/10 rounded-xl transition-colors text-zinc-500 hover:text-white"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
          <div className="w-20 h-20 bg-red-500/20 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="text-2xl font-black text-white mb-2">Error Loading Dashboard</h2>
          <p className="text-zinc-400 mb-8 max-w-md mx-auto">{error}</p>
          <button
            onClick={() => fetchUsers()}
            className="px-8 py-4 bg-red-500 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-red-600 transition-all shadow-lg shadow-red-500/20"
          >
            Retry Connection
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white flex items-center gap-3">
            <Shield className="w-8 h-8 text-emerald-500" />
            Admin Dashboard
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400 mt-1">
            Manage user approvals and roles
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => fetchUsers()}
            className="px-4 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2 text-sm font-semibold"
          >
            <Clock className="w-4 h-4" />
            Refresh
          </button>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all w-full sm:w-64"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="pl-10 pr-8 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all appearance-none"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredUsers.map((user) => (
            <motion.div
              key={user.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center">
                    <UserIcon className="w-6 h-6 text-zinc-500" />
                  </div>
                  <div>
                    <h3 className="font-bold text-zinc-900 dark:text-white truncate max-w-[150px]">
                      {user.displayName || 'No Name'}
                    </h3>
                    <p className="text-xs text-zinc-500 truncate max-w-[150px]">
                      {user.email}
                    </p>
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  user.status === 'approved' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                  user.status === 'pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                  'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                }`}>
                  {user.status}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-500">Role</span>
                    {updatingUserId === user.id && (
                      <RefreshCw className="w-3 h-3 text-emerald-500 animate-spin" />
                    )}
                  </div>
                  <select
                    value={user.role}
                    disabled={updatingUserId === user.id}
                    onChange={(e) => handleUpdateRole(user.id, e.target.value as any)}
                    className="bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded-lg font-semibold text-zinc-900 dark:text-white outline-none cursor-pointer disabled:opacity-50"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div className="flex gap-2 pt-2">
                  {user.status !== 'approved' && (
                    <button
                      onClick={() => handleUpdateStatus(user.id, 'approved')}
                      disabled={updatingUserId === user.id}
                      className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Approve
                    </button>
                  )}
                  {user.status !== 'rejected' && (
                    <button
                      onClick={() => handleUpdateStatus(user.id, 'rejected')}
                      disabled={updatingUserId === user.id}
                      className="flex-1 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-red-50 dark:hover:bg-red-900/20 text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-20">
          <Users className="w-16 h-16 text-zinc-200 dark:text-zinc-800 mx-auto mb-4" />
          <p className="text-zinc-500">No users found matching your criteria.</p>
        </div>
      )}

      <ConfirmationModal
        isOpen={modalConfig.isOpen}
        onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
        onConfirm={modalConfig.onConfirm}
        title={modalConfig.title}
        message={modalConfig.message}
        variant={modalConfig.variant}
      />

      <AnimatePresence>
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
