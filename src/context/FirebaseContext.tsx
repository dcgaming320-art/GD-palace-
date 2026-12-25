import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  DEFAULT_MENU_ITEMS,
  DEFAULT_ROOMS,
  DEFAULT_TABLES,
} from '../data/defaultCatalog';
import {
  DiningTable,
  MenuItem,
  Room,
  TableSlotLock,
} from '../types';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  rooms: Room[];
  tables: DiningTable[];
  menuItems: MenuItem[];
  catalogLoading: boolean;
  cloudCatalogSeeded: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
  seedDefaultCatalog: () => Promise<boolean>;
  fetchOccupiedSlots: (diningDate: string) => Promise<TableSlotLock[]>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [rooms, setRooms] = useState<Room[]>(DEFAULT_ROOMS);
  const [tables, setTables] = useState<DiningTable[]>(DEFAULT_TABLES);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(DEFAULT_MENU_ITEMS);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [cloudCatalogSeeded, setCloudCatalogSeeded] = useState(false);

  const checkAdminRole = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setIsAdmin(false);
      return;
    }
    if (
      firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
      firebaseUser.emailVerified
    ) {
      setIsAdmin(true);
      return;
    }
    try {
      const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
      setIsAdmin(adminDoc.exists());
    } catch {
      setIsAdmin(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      await checkAdminRole(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [checkAdminRole]);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [roomsSnap, tablesSnap, menuSnap] = await Promise.all([
        getDocs(query(collection(db, 'rooms'), where('available', 'in', [true, false]), limit(50))),
        getDocs(query(collection(db, 'tables'), where('active', 'in', [true, false]), limit(50))),
        getDocs(
          query(collection(db, 'menuItems'), where('available', 'in', [true, false]), limit(50)),
        ),
      ]);

      const fetchedRooms = roomsSnap.docs.map((d) => d.data() as Room);
      const fetchedTables = tablesSnap.docs.map((d) => d.data() as DiningTable);
      const fetchedMenu = menuSnap.docs.map((d) => d.data() as MenuItem);

      const hasCloudData =
        fetchedRooms.length > 0 && fetchedTables.length > 0 && fetchedMenu.length > 0;
      setCloudCatalogSeeded(hasCloudData);

      setRooms(fetchedRooms.length > 0 ? fetchedRooms : DEFAULT_ROOMS);
      setTables(fetchedTables.length > 0 ? fetchedTables : DEFAULT_TABLES);
      setMenuItems(fetchedMenu.length > 0 ? fetchedMenu : DEFAULT_MENU_ITEMS);
    } catch (error) {
      console.warn('Using bundled catalog fallback until cloud catalog is initialized:', error);
      setRooms(DEFAULT_ROOMS);
      setTables(DEFAULT_TABLES);
      setMenuItems(DEFAULT_MENU_ITEMS);
      setCloudCatalogSeeded(false);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await checkAdminRole(result.user);
      return result.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in could not be completed.';
      setAuthError(msg);
      return null;
    }
  }, [checkAdminRole]);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setIsAdmin(false);
  }, []);

  const seedDefaultCatalog = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    try {
      const batch = writeBatch(db);
      for (const room of DEFAULT_ROOMS) {
        batch.set(doc(db, 'rooms', room.id), {
          ...room,
          updatedAt: serverTimestamp(),
        });
      }
      for (const table of DEFAULT_TABLES) {
        batch.set(doc(db, 'tables', table.id), table);
      }
      for (const item of DEFAULT_MENU_ITEMS) {
        batch.set(doc(db, 'menuItems', item.id), item);
      }
      await batch.commit();
      await refreshCatalog();
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'rooms/tables/menuItems');
      return false;
    }
  }, [refreshCatalog]);

  const fetchOccupiedSlots = useCallback(async (diningDate: string): Promise<TableSlotLock[]> => {
    if (!diningDate) return [];
    const path = 'tableSlots';
    try {
      const snap = await getDocs(
        query(collection(db, path), where('diningDate', '==', diningDate), limit(50)),
      );
      return snap.docs.map((d) => d.data() as TableSlotLock);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        authError,
        rooms,
        tables,
        menuItems,
        catalogLoading,
        cloudCatalogSeeded,
        signInWithGoogle,
        signOutUser,
        refreshCatalog,
        seedDefaultCatalog,
        fetchOccupiedSlots,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
