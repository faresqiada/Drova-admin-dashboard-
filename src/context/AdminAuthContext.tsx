import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { AdminUser } from '../types';
import { adminUsersApi } from '../services/api';
import { auth, db } from '../services/firebase';

export type AuthCheckStatus = 'CHECKING' | 'AUTHENTICATED_ADMIN' | 'ACCESS_DENIED' | 'UNAUTHENTICATED';

interface AdminAuthContextType {
  currentAdmin: AdminUser | null;
  allAdmins: AdminUser[];
  setCurrentAdmin: (admin: AdminUser | null) => void;
  hasPermission: (permission: string) => boolean;
  refreshAdmins: () => Promise<void>;
  // Real Firebase Authentication & Firestore User Document State
  firebaseUser: User | null;
  firebaseUid: string | null;
  userDocRole: string | null;
  userDocData: Record<string, any> | null;
  isAdminVerified: boolean;
  authStatus: AuthCheckStatus;
  authErrorMessage: string | null;
  loginWithCredentials: (email: string, pass: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  recheckUserDoc: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [allAdmins, setAllAdmins] = useState<AdminUser[]>([]);
  const [currentAdmin, setCurrentAdmin] = useState<AdminUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [userDocRole, setUserDocRole] = useState<string | null>(null);
  const [userDocData, setUserDocData] = useState<Record<string, any> | null>(null);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [authStatus, setAuthStatus] = useState<AuthCheckStatus>('CHECKING');
  const [authErrorMessage, setAuthErrorMessage] = useState<string | null>(null);

  const checkUserAuthorization = useCallback(async (user: User | null) => {
    if (!user) {
      setFirebaseUser(null);
      setFirebaseUid(null);
      setUserDocRole(null);
      setUserDocData(null);
      setCurrentAdmin(null);
      setIsAdminVerified(false);
      setAuthStatus('UNAUTHENTICATED');
      setAuthErrorMessage('لم يتم العثور على جلسة مستخدم مسجل الدخول في Firebase Authentication. يرجى تسجيل الدخول بحساب المشرف.');
      return;
    }

    setFirebaseUser(user);
    setFirebaseUid(user.uid);
    setAuthStatus('CHECKING');
    setAuthErrorMessage(null);

    try {
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        setUserDocRole('DOCUMENT_NOT_FOUND');
        setUserDocData(null);
        setCurrentAdmin(null);
        setIsAdminVerified(false);
        setAuthStatus('ACCESS_DENIED');
        setAuthErrorMessage(
          `المستخدم مسجل في Firebase Auth بالمعرف (UID: ${user.uid})، لكن لا توجد وثيقة مطابقة في مسار Firestore: users/${user.uid}.`
        );
        return;
      }

      const data = userSnap.data();
      setUserDocData(data);
      const rawRole = (data.role || '').toString().trim();
      setUserDocRole(rawRole || 'NOT_SPECIFIED');

      // After authentication, read users/{firebaseUser.uid} from Firestore and allow access only when role === ADMIN.
      const isAuthorizedAdmin = rawRole === 'ADMIN';

      if (isAuthorizedAdmin) {
        setIsAdminVerified(true);
        setAuthStatus('AUTHENTICATED_ADMIN');
        setAuthErrorMessage(null);

        const realAdminUser: AdminUser = {
          id: user.uid,
          email: user.email || data.email || '',
          fullName: data.fullName || data.name || user.displayName || user.email || 'مشرف النظام',
          phone: data.phone || user.phoneNumber || '',
          avatarUrl: user.photoURL || data.avatarUrl || data.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          role: 'SUPER_ADMIN',
          permissions: Array.isArray(data.permissions) && data.permissions.length > 0
            ? data.permissions
            : ['ALL_PERMISSIONS', 'FINANCIAL_CONTROL', 'SYSTEM_CONFIG', 'KYC_APPROVAL', 'USER_MANAGEMENT'],
          isActive: data.isActive !== false,
          lastLoginAt: new Date().toISOString(),
          createdAt: data.createdAt || new Date().toISOString(),
        };
        setCurrentAdmin(realAdminUser);
      } else {
        setCurrentAdmin(null);
        setIsAdminVerified(false);
        setAuthStatus('ACCESS_DENIED');
        setAuthErrorMessage(
          `تم رفض الوصول: المستخدم المسجل (UID: ${user.uid} - ${user.email || 'بدون بريد'}) يملك الدور "${rawRole || 'غير محدد'}" في وثيقة users/${user.uid}. يتطلب الوصول دور "ADMIN" حصراً.`
        );
      }
    } catch (err: any) {
      console.error('Error checking users/{UID} in Firestore:', err);
      setCurrentAdmin(null);
      setIsAdminVerified(false);
      setAuthStatus('ACCESS_DENIED');
      setAuthErrorMessage(`خطأ أثناء قراءة وثيقة المستخدم users/${user.uid}: ${err?.message || err}`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      checkUserAuthorization(user);
    });

    return () => unsubscribe();
  }, [checkUserAuthorization]);

  const recheckUserDoc = async () => {
    await checkUserAuthorization(auth.currentUser);
  };

  const loginWithCredentials = async (email: string, pass: string) => {
    setAuthStatus('CHECKING');
    setAuthErrorMessage(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      await checkUserAuthorization(cred.user);
    } catch (e: any) {
      setAuthStatus('UNAUTHENTICATED');
      setAuthErrorMessage(e?.message || 'فشل تسجيل الدخول. يرجى التحقق من البريد وكلمة المرور.');
      throw e;
    }
  };

  const loginWithGoogle = async () => {
    setAuthStatus('CHECKING');
    setAuthErrorMessage(null);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await checkUserAuthorization(result.user);
    } catch (e: any) {
      console.error('Google Sign-In Error:', e);
      setAuthStatus('UNAUTHENTICATED');
      if (e?.code === 'auth/popup-closed-by-user') {
        setAuthErrorMessage('تم إغلاق نافذة تسجيل الدخول عبر Google قبل إتمام العملية.');
      } else if (e?.code === 'auth/popup-blocked') {
        setAuthErrorMessage('تم حظر النافذة المنبثقة من قبل المتصفح. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.');
      } else if (e?.code === 'auth/unauthorized-domain' || e?.code === 'auth/invalid-continue-uri') {
        setAuthErrorMessage('نطاق التطبيق غير مدرج في Authorized Domains ضمن إعدادات Firebase Auth. يرجى التحقق من إعدادات النطاقات المصرح بها في مشروع Firebase.');
      } else {
        setAuthErrorMessage(e?.message || 'فشل تسجيل الدخول باستخدام Google. يرجى المحاولة مرة أخرى.');
      }
      throw e;
    }
  };

  const logout = async () => {
    await signOut(auth);
    setFirebaseUser(null);
    setFirebaseUid(null);
    setUserDocRole(null);
    setUserDocData(null);
    setCurrentAdmin(null);
    setIsAdminVerified(false);
    setAuthStatus('UNAUTHENTICATED');
    setAuthErrorMessage('تم تسجيل الخروج بنجاح.');
  };

  const refreshAdmins = async () => {
    try {
      const admins = await adminUsersApi.getAdmins();
      if (admins.length > 0) {
        setAllAdmins(admins);
        if (currentAdmin) {
          const match = admins.find((a) => a.id === currentAdmin.id);
          if (match) setCurrentAdmin(match);
        }
      }
    } catch (e) {
      console.warn('Failed to load admins list:', e);
    }
  };

  const hasPermission = (permission: string) => {
    if (!isAdminVerified || !currentAdmin) return false;
    if (currentAdmin.role === 'SUPER_ADMIN') return true;
    return currentAdmin.permissions.includes('ALL_PERMISSIONS') || currentAdmin.permissions.includes(permission);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        currentAdmin,
        allAdmins,
        setCurrentAdmin,
        hasPermission,
        refreshAdmins,
        firebaseUser,
        firebaseUid,
        userDocRole,
        userDocData,
        isAdminVerified,
        authStatus,
        authErrorMessage,
        loginWithCredentials,
        loginWithGoogle,
        logout,
        recheckUserDoc,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  return ctx;
};

