import { create } from 'zustand';

interface AuthState {
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  // Initialize from localStorage in case the user refreshes the page
  token: localStorage.getItem('api_forge_token'),
  isAuthenticated: !!localStorage.getItem('api_forge_token'),
  
  login: (token: string) => {
    localStorage.setItem('api_forge_token', token);
    set({ token, isAuthenticated: true });
  },
  
  logout: () => {
    localStorage.removeItem('api_forge_token');
    set({ token: null, isAuthenticated: false });
  },
}));