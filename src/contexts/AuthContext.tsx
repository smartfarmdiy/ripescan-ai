import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile,
  updatePassword,
  deleteUser,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  updateDoc,
  onSnapshot, 
  serverTimestamp,
  deleteDoc
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured, handleFirestoreError, OperationType } from '../lib/firebase';

interface User {
  email: string | null;
  name: string | null;
  uid: string;
  role: 'admin' | 'user';
  status: 'pending' | 'approved' | 'rejected';
  isSubscribed?: boolean;
  subscriptionPlan?: string;
  bio?: string;
  location?: string;
  phone?: string;
  occupation?: string;
  avatarUrl?: string;
  website?: string;
  twitter?: string;
  createdAt?: number | string | any;
  preferences?: {
    showMasks: boolean;
    notifications: boolean;
    highPrecision: boolean;
    autoSave: boolean;
  };
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  updateUserProfile: (data: Partial<User>) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
  isFirebaseConfigured: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ADMIN_EMAIL = 'jatuphonplo@gmail.com'.toLowerCase();

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      // Mock mode: Check local storage
      const savedUser = localStorage.getItem('ripescan_user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
      setIsLoading(false);
      return;
    }

    let unsubscribeDoc: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser: FirebaseUser | null) => {
      if (unsubscribeDoc) {
        unsubscribeDoc();
        unsubscribeDoc = undefined;
      }

      if (firebaseUser) {
        const userEmail = firebaseUser.email?.toLowerCase() || '';
        const isAdminEmail = userEmail === ADMIN_EMAIL;

        if (!db) {
          setUser({
            email: firebaseUser.email,
            name: firebaseUser.displayName,
            uid: firebaseUser.uid,
            role: isAdminEmail ? 'admin' : 'user',
            status: isAdminEmail ? 'approved' : 'pending'
          });
          setIsLoading(false);
          return;
        }

        const userDocRef = doc(db, 'users', firebaseUser.uid);
        unsubscribeDoc = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            
            // Auto-fix admin document if needed
            if (isAdminEmail && (data.role !== 'admin' || data.status !== 'approved')) {
              updateDoc(userDocRef, { 
                role: 'admin', 
                status: 'approved' 
              }).catch(err => {
                if (process.env.NODE_ENV === 'development') {
                  console.error("Failed to auto-fix admin doc:", err);
                }
                handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
              });
            }

            setUser({
              email: firebaseUser.email,
              name: data.displayName || firebaseUser.displayName,
              uid: firebaseUser.uid,
              role: (isAdminEmail || data.role === 'admin') ? 'admin' : 'user',
              status: (isAdminEmail || data.status === 'approved') ? 'approved' : (data.status || 'pending'),
              isSubscribed: isAdminEmail || data.isSubscribed || false,
              subscriptionPlan: data.subscriptionPlan || (isAdminEmail ? 'admin' : 'free'),
              bio: data.bio,
              location: data.location,
              phone: data.phone,
              occupation: data.occupation,
              avatarUrl: data.avatarUrl,
              website: data.website,
              twitter: data.twitter,
              createdAt: data.createdAt,
              preferences: data.preferences || {
                showMasks: true,
                notifications: true,
                highPrecision: false,
                autoSave: true
              }
            });
          } else {
            if (isAdminEmail) {
              setDoc(userDocRef, {
                email: userEmail,
                displayName: firebaseUser.displayName || 'Admin',
                role: 'admin',
                status: 'approved',
                createdAt: serverTimestamp()
              }).catch(err => {
                if (process.env.NODE_ENV === 'development') {
                  console.error("CRITICAL: Failed to create admin doc in Firestore:", err);
                  if (err.code === 'permission-denied') {
                    console.error("TROUBLESHOOTING: This is likely a Firestore security rules issue. " +
                      "Ensure that 'jatuphonplo@gmail.com' has permission to create its own document " +
                      "in the 'users' collection. Check your firestore.rules file.");
                  }
                }
                handleFirestoreError(err, OperationType.CREATE, `users/${firebaseUser.uid}`);
              });
            }
            
            setUser({
              email: firebaseUser.email,
              name: firebaseUser.displayName,
              uid: firebaseUser.uid,
              role: isAdminEmail ? 'admin' : 'user',
              status: isAdminEmail ? 'approved' : 'pending',
              isSubscribed: isAdminEmail ? true : false,
              subscriptionPlan: isAdminEmail ? 'admin' : 'free'
            });
          }
          setIsLoading(false);
        }, (error) => {
        if (process.env.NODE_ENV === 'development') {
          console.error("Firestore snapshot error:", error);
        }
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
          // Fallback to default state on error
          setUser({
            email: firebaseUser.email,
            name: firebaseUser.displayName,
            uid: firebaseUser.uid,
            role: isAdminEmail ? 'admin' : 'user',
            status: isAdminEmail ? 'approved' : 'pending',
            isSubscribed: isAdminEmail ? true : false,
            subscriptionPlan: isAdminEmail ? 'admin' : 'free'
          });
          setIsLoading(false);
        });
      } else {
        setUser(null);
        setIsLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeDoc) unsubscribeDoc();
    };
  }, []);

  const login = React.useCallback(async (email: string, password: string) => {
    const lowerEmail = email.toLowerCase();
    if (!isFirebaseConfigured || !auth) {
      // Mock login
      const userData: User = { 
        email: lowerEmail, 
        name: lowerEmail.split('@')[0], 
        uid: 'mock-uid',
        role: lowerEmail === ADMIN_EMAIL ? 'admin' : 'user',
        status: 'approved',
        isSubscribed: lowerEmail === ADMIN_EMAIL ? true : false,
        subscriptionPlan: lowerEmail === ADMIN_EMAIL ? 'admin' : 'free'
      };
      setUser(userData);
      localStorage.setItem('ripescan_user', JSON.stringify(userData));
      return;
    }
    await signInWithEmailAndPassword(auth, lowerEmail, password);
  }, [isFirebaseConfigured]);

  const register = React.useCallback(async (email: string, password: string, name: string) => {
    const lowerEmail = email.toLowerCase();
    if (!isFirebaseConfigured || !auth || !db) {
      // Mock register
      const userData: User = { 
        email: lowerEmail, 
        name, 
        uid: 'mock-uid',
        role: lowerEmail === ADMIN_EMAIL ? 'admin' : 'user',
        status: lowerEmail === ADMIN_EMAIL ? 'approved' : 'pending',
        isSubscribed: lowerEmail === ADMIN_EMAIL ? true : false,
        subscriptionPlan: lowerEmail === ADMIN_EMAIL ? 'admin' : 'free'
      };
      setUser(userData);
      localStorage.setItem('ripescan_user', JSON.stringify(userData));
      return;
    }
    const userCredential = await createUserWithEmailAndPassword(auth, lowerEmail, password);
    await updateProfile(userCredential.user, { displayName: name });
    
    const role = lowerEmail === ADMIN_EMAIL ? 'admin' : 'user';
    const status = lowerEmail === ADMIN_EMAIL ? 'approved' : 'pending';

    try {
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        email: lowerEmail,
        displayName: name,
        role,
        status,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error("Error creating user profile in Firestore:", error);
      }
      handleFirestoreError(error, OperationType.CREATE, `users/${userCredential.user.uid}`);
      // We don't throw here because the Auth account is already created.
      // The onSnapshot listener will handle the missing document by setting a default state.
    }
  }, [isFirebaseConfigured]);

  const updateUserProfile = React.useCallback(async (data: Partial<User>) => {
    if (!user) return;

    if (!isFirebaseConfigured || !auth || !db) {
      // Mock update
      const updatedUser = { ...user, ...data };
      setUser(updatedUser);
      localStorage.setItem('ripescan_user', JSON.stringify(updatedUser));
      return;
    }

    const userDocRef = doc(db, 'users', user.uid);
    const updateData: Partial<{
      displayName: string;
      bio: string;
      location: string;
      phone: string;
      occupation: string;
      avatarUrl: string;
      website: string;
      twitter: string;
      preferences: User['preferences'];
      isSubscribed: boolean;
      subscriptionPlan: string;
    }> = {};
    if (data.name) updateData.displayName = data.name;
    if (data.bio !== undefined) updateData.bio = data.bio;
    if (data.location !== undefined) updateData.location = data.location;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.occupation !== undefined) updateData.occupation = data.occupation;
    if (data.avatarUrl !== undefined) updateData.avatarUrl = data.avatarUrl;
    if (data.website !== undefined) updateData.website = data.website;
    if (data.twitter !== undefined) updateData.twitter = data.twitter;
    if (data.preferences !== undefined) updateData.preferences = data.preferences;
    if (data.isSubscribed !== undefined) updateData.isSubscribed = data.isSubscribed;
    if (data.subscriptionPlan !== undefined) updateData.subscriptionPlan = data.subscriptionPlan;

    try {
      await updateDoc(userDocRef, updateData);
      if (data.name && auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: data.name });
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error("Error updating user profile:", error);
      }
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      throw error;
    }
  }, [user, isFirebaseConfigured]);

  const changePassword = React.useCallback(async (newPassword: string) => {
    if (!auth?.currentUser) throw new Error('No user logged in');
    if (!isFirebaseConfigured) {
      return;
    }
    await updatePassword(auth.currentUser, newPassword);
  }, [isFirebaseConfigured]);

  const deleteAccount = React.useCallback(async () => {
    if (!user) return;
    if (!isFirebaseConfigured || !auth || !db) {
      setUser(null);
      localStorage.removeItem('ripescan_user');
      return;
    }

    const firebaseUser = auth.currentUser;
    if (!firebaseUser) throw new Error('No user logged in');

    try {
      // Delete Firestore document first
      await deleteDoc(doc(db, 'users', user.uid));
      
      // Delete Auth user
      await deleteUser(firebaseUser);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error("Error deleting account:", error);
      }
      handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}`);
      throw error;
    }
  }, [user, isFirebaseConfigured]);

  const logout = React.useCallback(async () => {
    if (!isFirebaseConfigured || !auth) {
      setUser(null);
      localStorage.removeItem('ripescan_user');
      return;
    }
    await signOut(auth);
  }, [isFirebaseConfigured]);

  const value = React.useMemo(() => ({ 
    user, 
    login, 
    register, 
    updateUserProfile, 
    changePassword,
    deleteAccount,
    logout, 
    isLoading, 
    isFirebaseConfigured 
  }), [
    user, 
    login, 
    register, 
    updateUserProfile, 
    changePassword,
    deleteAccount,
    logout, 
    isLoading, 
    isFirebaseConfigured
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
