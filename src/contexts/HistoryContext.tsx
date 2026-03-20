import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  onSnapshot, 
  deleteDoc, 
  doc, 
  orderBy, 
  limit,
  serverTimestamp,
  writeBatch,
  getDocs,
  updateDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { FruitDetection } from '../services/gemini';

export interface HistoryItem {
  id: string;
  timestamp: any;
  image: string;
  results: FruitDetection[];
  userId?: string;
  feedback?: 'accurate' | 'inaccurate';
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
}

interface HistoryContextType {
  history: HistoryItem[];
  addToHistory: (image: string, results: FruitDetection[], location?: HistoryItem['location']) => Promise<string | undefined>;
  removeFromHistory: (id: string) => void;
  clearHistory: () => void;
  updateFeedback: (id: string, feedback: 'accurate' | 'inaccurate') => void;
}

const HistoryContext = createContext<HistoryContextType | undefined>(undefined);

export function HistoryProvider({ children }: { children: React.ReactNode }) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const { user, isFirebaseConfigured } = useAuth();

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user) {
      const savedHistory = localStorage.getItem('ripescan_history');
      if (savedHistory) {
        try {
          setHistory(JSON.parse(savedHistory));
        } catch (e) {
          // Silently fail or handle gracefully
        }
      }
      return;
    }

    const q = query(
      collection(db, 'history'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: HistoryItem[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        // Parse results if it's a string (JSON)
        const results = typeof data.results === 'string' 
          ? JSON.parse(data.results) 
          : data.results;
          
        // Handle Firestore Timestamp objects and null timestamps (pending writes)
        let timestamp = data.timestamp;
        if (timestamp && typeof timestamp.toDate === 'function') {
          timestamp = timestamp.toDate().getTime();
        } else if (!timestamp) {
          timestamp = Date.now(); // Fallback for pending writes
        } else if (timestamp instanceof Date) {
          timestamp = timestamp.getTime();
        }
          
        items.push({ 
          id: doc.id, 
          ...data,
          timestamp,
          results 
        } as HistoryItem);
      });
      setHistory(items);
    }, (error) => {
      // Snapshot error
    });

    return () => unsubscribe();
  }, [user, isFirebaseConfigured]);

  const compressImage = (base64Str: string, maxWidth = 600, maxHeight = 600): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.6)); // Compress to JPEG 0.6 quality
      };
      img.onerror = () => resolve(base64Str);
    });
  };

  const addToHistory = React.useCallback(async (image: string, results: FruitDetection[], location?: HistoryItem['location']): Promise<string | undefined> => {
    const compressedImage = await compressImage(image);

    if (!isFirebaseConfigured || !db || !user) {
      const newItem: HistoryItem = {
        id: Math.random().toString(36).substring(2, 11),
        timestamp: Date.now(),
        image: compressedImage,
        results,
        location,
      };
      
      setHistory(prev => {
        const updatedHistory = [newItem, ...prev].slice(0, 20);
        localStorage.setItem('ripescan_history', JSON.stringify(updatedHistory));
        return updatedHistory;
      });
      return newItem.id;
    }

    try {
      const docRef = await addDoc(collection(db, 'history'), {
        userId: user.uid,
        timestamp: serverTimestamp(),
        image: compressedImage,
        // Serialize results to JSON string to avoid nested array error in Firestore
        results: JSON.stringify(results),
        location: location || null
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'history');
      return undefined;
    }
  }, [user, isFirebaseConfigured]);

  const removeFromHistory = React.useCallback(async (id: string) => {
    if (!isFirebaseConfigured || !db || !user) {
      setHistory(prev => {
        const updatedHistory = prev.filter(item => item.id !== id);
        localStorage.setItem('ripescan_history', JSON.stringify(updatedHistory));
        return updatedHistory;
      });
      return;
    }

    try {
      await deleteDoc(doc(db, 'history', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `history/${id}`);
    }
  }, [user, isFirebaseConfigured]);

  const clearHistory = React.useCallback(async () => {
    if (!isFirebaseConfigured || !db || !user) {
      setHistory([]);
      localStorage.removeItem('ripescan_history');
      return;
    }

    try {
      const q = query(collection(db, 'history'), where('userId', '==', user.uid));
      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      snapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'history (batch)');
    }
  }, [user, isFirebaseConfigured]);

  const updateFeedback = React.useCallback(async (id: string, feedback: 'accurate' | 'inaccurate') => {
    if (!isFirebaseConfigured || !db || !user) {
      setHistory(prev => {
        const updatedHistory = prev.map(item => 
          item.id === id ? { ...item, feedback } : item
        );
        localStorage.setItem('ripescan_history', JSON.stringify(updatedHistory));
        return updatedHistory;
      });
      return;
    }

    try {
      await updateDoc(doc(db, 'history', id), { feedback });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `history/${id}`);
    }
  }, [user, isFirebaseConfigured]);

  const value = React.useMemo(() => ({ 
    history, 
    addToHistory, 
    removeFromHistory, 
    clearHistory,
    updateFeedback
  }), [history, addToHistory, removeFromHistory, clearHistory, updateFeedback]);

  return (
    <HistoryContext.Provider value={value}>
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  const context = useContext(HistoryContext);
  if (context === undefined) {
    throw new Error('useHistory must be used within a HistoryProvider');
  }
  return context;
}
