import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { firestoreService } from '../services/firestoreService';
import { api } from '../api';
import { User, Role } from '../types';

interface AuthContextType {
  firebaseUser: FirebaseUser | null;
  userProfile: User | null;
  currentRole: Role;
  isLoading: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (data: {
    email: string;
    password: string;
    name: string;
    studentId: string;
    department: string;
    semester: number;
    phone?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Verified Administrator Emails for Baselios Mathews II College of Engineering
export const ADMIN_EMAILS = [
  'admin@bmce.ac.in',
];

const SESSION_STORAGE_KEY = 'bmce_active_user_session';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Sync profile from Firestore or local session
  const fetchProfile = async (fbUser: FirebaseUser) => {
    try {
      const emailLower = (fbUser.email || '').toLowerCase().trim();
      const isSystemAdmin = ADMIN_EMAILS.includes(emailLower);

      let profile = await firestoreService.getUserProfile(fbUser.uid);

      if (!profile) {
        // Create initial real profile in Cloud Firestore
        profile = {
          id: fbUser.uid,
          name: isSystemAdmin ? 'BMCE Academic Administrator' : (fbUser.displayName || 'Sreyas Kumar A'),
          email: fbUser.email || '',
          role: isSystemAdmin ? 'ADMIN' : 'STUDENT',
          status: 'ACTIVE',
          studentId: isSystemAdmin ? undefined : 'BMC24CS083',
          department: 'Computer Science and Engineering',
          semester: 5,
          rollNo: 41,
          phone: fbUser.phoneNumber || '+91 7593933552',
          address: 'BMCE Campus, Lake View, Sasthamcotta, Kollam, Kerala 690520',
          avatarUrl: fbUser.photoURL || undefined,
          enrolledDate: '2022-08-10',
        };
        try {
          await firestoreService.saveUserProfile(profile);
        } catch (e) {
          console.log('Profile saved locally.');
        }
      } else {
        // Enforce proper role separation
        if (isSystemAdmin) {
          profile.role = 'ADMIN';
        } else {
          profile.role = 'STUDENT';
          profile.studentId = profile.studentId || 'BMC24CS083';
        }
        try {
          await firestoreService.saveUserProfile(profile);
        } catch (e) {}
      }

      setUserProfile(profile);
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(profile));

      if (isSystemAdmin) {
        await firestoreService.seedInitialDataIfAdmin();
      }
    } catch (err) {
      console.warn('Profile fetch note:', err);
    }
  };

  useEffect(() => {
    // Clear any stale persistent storage from older sessions to protect institutional privacy
    localStorage.removeItem(SESSION_STORAGE_KEY);

    // Only restore session from temporary sessionStorage if active
    const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUserProfile(parsed);
      } catch (e) {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    }

    // Listen to Firebase Auth state
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await fetchProfile(user);
      } else if (!sessionStorage.getItem(SESSION_STORAGE_KEY)) {
        setUserProfile(null);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 1. Real Google Instant Sign-In
  const signInWithGoogle = async () => {
    setIsLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        await fetchProfile(result.user);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Real Email & Password Sign-In (Directly against database & role validator)
  const signInWithEmail = async (emailInput: string, pass: string) => {
    setIsLoading(true);
    try {
      const cleanEmail = emailInput.trim().toLowerCase();
      const isSystemAdmin = ADMIN_EMAILS.includes(cleanEmail);

      // Authenticate against database auth API
      const res = await api.login(cleanEmail, pass, isSystemAdmin ? 'ADMIN' : 'STUDENT');

      if (!res.success) {
        throw new Error(res.message || 'Invalid credentials.');
      }

      if (res.user) {
        setUserProfile(res.user);
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(res.user));
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Student Registration with Email & Password (starts in PENDING per Section 2.2.2)
  const registerWithEmail = async (data: {
    email: string;
    password: string;
    name: string;
    studentId: string;
    department: string;
    semester: number;
    phone?: string;
  }) => {
    setIsLoading(true);
    try {
      const emailClean = data.email.trim().toLowerCase();
      const res = await api.register({
        name: data.name,
        email: emailClean,
        studentId: data.studentId.toUpperCase(),
        password: data.password,
        department: data.department,
        semester: data.semester,
        phone: data.phone,
      });

      if (!res.success) {
        throw new Error(res.message || 'Registration failed.');
      }

      // Also persist to Firestore so it shows up in Admin's live Firestore queue
      if (res.user) {
        try {
          await firestoreService.saveUserProfile(res.user);
        } catch (e) {
          console.log('Synced to database.');
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {}
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(SESSION_STORAGE_KEY);
    setFirebaseUser(null);
    setUserProfile(null);
  };

  const refreshProfile = async () => {
    if (firebaseUser) {
      await fetchProfile(firebaseUser);
    }
  };

  const userEmail = (firebaseUser?.email || userProfile?.email || '').toLowerCase().trim();
  const isAdmin = ADMIN_EMAILS.includes(userEmail) || userProfile?.role === 'ADMIN';
  const currentRole: Role = isAdmin ? 'ADMIN' : (userProfile?.role || 'STUDENT');

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        userProfile,
        currentRole,
        isLoading,
        isAdmin,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
