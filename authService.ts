
import { supabase, isSupabaseConfigured, db, supabaseAnonKey, supabaseUrl } from './supabaseClient';

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  onboardingComplete?: boolean;
}

type AuthCallback = (user: User | null) => void;

class ResilientAuthService {
  private listeners: AuthCallback[] = [];
  private currentUser: User | null = null;
  private STORAGE_KEY = 'oneness_kingdom_user_meta';
  private SIGNIN_URL = `${supabaseUrl}/functions/v1/signin`;
  private SIGNOUT_URL = `${supabaseUrl}/functions/v1/signout`;

  constructor() {
    this.init();
  }

  private async init() {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        this.currentUser = parsed;
        // Only notify immediately when Supabase is not configured (dev stub mode)
        if (!isSupabaseConfigured) {
          this.notifyListeners(this.currentUser);
        }
      } catch (e) {
        localStorage.removeItem(this.STORAGE_KEY);
      }
    }

    if (isSupabaseConfigured) {
      supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_OUT') {
          this.updateState(null);
        } else if ((event === 'INITIAL_SESSION' || event === 'SIGNED_IN') && session?.user) {
          const sUser = session.user;
          const user: User = {
            uid: sUser.id,
            email: sUser.email,
            displayName: (sUser.user_metadata?.full_name as string) || sUser.email?.split('@')[0] || null,
            photoURL: (sUser.user_metadata?.avatar_url as string) || null
          };
          const profile = await this.ensureProfileExists(user);
          user.onboardingComplete = profile?.onboarding_completed;
          this.updateState(user);
        } else if (event === 'INITIAL_SESSION' && !session) {
          this.updateState(null);
        }
      });
    }
  }

  private async ensureProfileExists(user: User) {
    if (!isSupabaseConfigured) return null;
    const { data: profile, error } = await db.profiles.get(user.uid);
    if (error && error.code === 'PGRST116') {
      const { data: newProfile } = await db.profiles.upsert({
        id: user.uid,
        username: user.email?.split('@')[0] || `user_${Date.now()}`,
        full_name: user.displayName || user.email?.split('@')[0] || 'Traveler',
        avatar_url: user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName || user.email}&background=d4b996&color=fff`,
      });
      return newProfile;
    }
    return profile;
  }

  private updateState(user: User | null) {
    this.currentUser = user;
    if (user) {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(this.STORAGE_KEY);
      localStorage.removeItem('onboarding_complete');
    }
    this.notifyListeners(user);
  }

  private notifyListeners(user: User | null) {
    this.listeners.forEach(callback => callback(user));
  }

  onAuthStateChanged(callback: AuthCallback) {
    this.listeners.push(callback);
    callback(this.currentUser);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  async signInWithEmailAndPassword(email: string, pass: string): Promise<User> {
    if (!isSupabaseConfigured) {
      await new Promise(r => setTimeout(r, 600));
      const user = { uid: 'dev-' + btoa(email), email, displayName: email.split('@')[0], photoURL: null };
      this.updateState(user);
      return user;
    }

    try {
      const { data: pwData, error: pwError } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (pwError) {
        throw new Error(this.translateError(pwError.message));
      }

      const userFromPw = pwData?.user;
      const user: User = {
        uid: userFromPw?.id || 'unknown',
        email: userFromPw?.email || email,
        displayName: (userFromPw?.email || email).split('@')[0],
        photoURL: (userFromPw?.user_metadata?.avatar_url as string) || null
      };

      const profile = await this.ensureProfileExists(user);
      user.onboardingComplete = profile?.onboarding_completed;
      this.updateState(user);
      return user;
    } catch (err: any) {
      throw new Error(this.translateError(err.message || 'ログインに失敗しました。'));
    }
  }

  async createUserWithEmailAndPassword(email: string, pass: string): Promise<User> {
    if (!isSupabaseConfigured) {
      const user = { uid: 'dev-' + btoa(email), email, displayName: email.split('@')[0], photoURL: null };
      this.updateState(user);
      return user;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: pass,
        options: { data: { full_name: email.split('@')[0] } }
      });
      if (error) throw error;
      if (!data.user) throw new Error('登録に失敗しました。');
      
      return await this.signInWithEmailAndPassword(email, pass);
    } catch (err: any) {
      throw new Error(this.translateError(err.message));
    }
  }

  async updateProfile(updates: { displayName?: string, photoURL?: string }) {
    if (!this.currentUser) return null;

    if (!isSupabaseConfigured) {
      const updated = { ...this.currentUser, ...updates };
      this.updateState(updated);
      return updated;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: updates.displayName, avatar_url: updates.photoURL }
      });
      if (error) throw error;
      
      await db.profiles.upsert({
        id: this.currentUser.uid,
        full_name: updates.displayName,
        avatar_url: updates.photoURL
      });

      const user = {
        ...this.currentUser,
        displayName: updates.displayName || this.currentUser.displayName,
        photoURL: updates.photoURL || this.currentUser.photoURL
      };
      this.updateState(user);
      return user;
    } catch (err) {
      console.error("Update Profile Error:", err);
      return this.currentUser;
    }
  }

  async signOut() {
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
        await fetch(this.SIGNOUT_URL, { 
          method: 'POST', 
          headers: {
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${supabaseAnonKey}`
          },
          credentials: 'include' 
        }).catch(err => console.warn("Signout function unreachable:", err.message));
      } catch (e) {
        console.error("Signout error:", e);
      }
    }
    this.updateState(null);
  }

  private translateError(msg: string): string {
    if (msg.includes('Invalid login credentials')) return 'メールアドレスまたはパスワードが正しくありません。';
    if (msg.includes('User already registered')) return 'このメールアドレスは既に登録されています。';
    return msg;
  }
}

export const authService = new ResilientAuthService();
