import { create } from 'zustand';
import { sessionStore } from '../services/sessionStore';

interface AuthState {
  isAuthed: boolean;
  phone: string;
  authError: string | null;
  setAuthed: (v: boolean) => void;
  setPhone: (v: string) => void;
  setAuthError: (error: string | null) => void;
  checkSession: () => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthed: sessionStore.hasSession(),
  phone: '',
  authError: null,
  setAuthed: (isAuthed) => set({ isAuthed, authError: null }),
  setPhone: (phone) => set({ phone }),
  setAuthError: (authError) => set({ authError }),
  checkSession: () => set({ isAuthed: sessionStore.hasSession() }),
  logout: () => {
    sessionStore.delete('session');
    set({ isAuthed: false, phone: '', authError: null });
  },
}));
