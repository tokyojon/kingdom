
import { createClient } from '@supabase/supabase-js';
import { UserProfile, Listing, WalletTransaction, Post, CommunityGroup, BusinessPage, FlaggedContent } from './types';

const getEnv = (key: string) => {
  const metaEnv = (typeof import.meta !== 'undefined' && (import.meta as any).env) ? (import.meta as any).env : undefined;
  if (metaEnv && metaEnv[key]) return metaEnv[key];
  const viteKey = `VITE_${key}`;
  if (metaEnv && metaEnv[viteKey]) return metaEnv[viteKey];
  const nextPublicKey = `NEXT_PUBLIC_${key}`;
  if (metaEnv && metaEnv[nextPublicKey]) return metaEnv[nextPublicKey];
  if (typeof process !== 'undefined' && process.env && process.env[key]) return process.env[key];
  if ((window as any).process?.env?.[key]) return (window as any).process.env[key];
  const nextKey = `NEXT_PUBLIC_${key}`;
  if (typeof process !== 'undefined' && process.env && process.env[nextKey]) return process.env[nextKey];
  return null;
};

export const supabaseUrl = getEnv("SUPABASE_URL") || "https://mvivdndbuyfzsbtszqir.supabase.co";
export const supabaseAnonKey = getEnv('SUPABASE_ANON_KEY') || getEnv('SUPABASE_PUBLISHABLE_DEFAULT_KEY') || 'sb_publishable_dev_placeholder';

export const isSupabaseConfigured = !!supabaseUrl && !!supabaseAnonKey && supabaseUrl.startsWith('https://') && supabaseAnonKey !== 'sb_publishable_dev_placeholder';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
export const getFunctionUrl = (name: string) => `${supabaseUrl}/functions/v1/${name}`;

// Real-world helper methods aligned with DATABASE SCHEMA.txt
export const db = {
  profiles: {
    get: async (id: string) => {
      if (!isSupabaseConfigured) {
        return { data: null, error: { message: 'Supabase not configured' } };
      }
      const { data, error } = await supabase.from('profiles').select('*').eq('id', id).single();
      return { data, error };
    },
    upsert: async (profile: any) => {
      if (!isSupabaseConfigured) {
        return { data: profile, error: null };
      }
      const { data, error } = await supabase.from('profiles').upsert(profile).select().single();
      return { data, error };
    },
    adjustStats: async (userId: string, deltaWNP: number, deltaKarma: number, deltaHonor: number) => {
      // Note: In a real production app, this should be done via a Postgres Function (RPC) 
      // to ensure atomicity and security. Here we simulate it with upsert/update.
      const { data: current } = await supabase.from('profiles').select('*').eq('id', userId).single();
      if (!current) return { error: 'Profile not found' };
      
      const { error } = await supabase.from('profiles').update({
        wnp_balance: (current.wnp_balance || 0) + deltaWNP,
        karma_score: Math.max(0, Math.min(100, (current.karma_score || 100) + deltaKarma)),
        honor_points: (current.honor_points || 0) + deltaHonor
      }).eq('id', userId);

      // Record transaction
      if (deltaWNP !== 0) {
        await supabase.from('wallet_transactions').insert({
          user_id: userId,
          amount: deltaWNP,
          description: deltaWNP > 0 ? 'コミュニティ貢献報酬' : 'ガイドライン違反ペナルティ',
        });
      }

      return { error };
    }
  },
  posts: {
    list: async () => {
      const { data, error } = await supabase.from('posts').select('*').order('created_at', { ascending: false });
      return { data, error };
    },
    create: async (post: any) => {
      const { data, error } = await supabase.from('posts').insert(post).select().single();
      return { data, error };
    },
    updateStatus: async (postId: string, status: string) => {
      return await supabase.from('posts').update({ moderation_status: status }).eq('id', postId);
    }
  },
  flags: {
    list: async () => {
      const { data, error } = await supabase.from('flagged_content').select('*').order('created_at', { ascending: false });
      return { data, error };
    },
    create: async (flag: any) => {
      return await supabase.from('flagged_content').insert(flag);
    },
    delete: async (flagId: string) => {
      return await supabase.from('flagged_content').delete().eq('id', flagId);
    }
  },
  transactions: {
    listByUser: async (userId: string) => {
      if (!isSupabaseConfigured) {
        return { data: [], error: null };
      }
      const { data, error } = await supabase
        .from('wallet_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      return { data, error };
    }
  },
  marketplace: {
    listRecent: async (limit = 5) => {
      if (!isSupabaseConfigured) {
        return { data: [], error: null };
      }
      const { data, error } = await supabase
        .from('marketplace_listings').select('*').order('created_at', { ascending: false }).limit(limit);
      return { data, error };
    }
  },
  groups: {
    list: async () => {
      const { data, error } = await supabase.from('communities').select('*');
      return { data, error };
    }
  }
};

// --- Fallback Mock Data (For initial UI reference only) ---
export const mockUser: UserProfile = {
  id: 'user-123',
  username: '@kenji_t',
  displayName: 'Kenji Tanaka',
  nickname: 'Starlight Traveler',
  bio: '東京在住のデザイナー。ミニマリズムと自然が好きです。',
  personaBio: '無限の銀河を旅する、静かな観察者。',
  avatarUrl: 'https://picsum.photos/seed/kenji/200',
  personaAvatarUrl: 'https://picsum.photos/seed/persona/200',
  wnpBalance: 12405,
  ontBalance: 3000,
  karmaScore: 98,
  honorPoints: 450,
  role: 'コミュニティリーダー',
  privacySettings: {
    marketplace: 2,
    community: 3,
    friends: 1,
    groups: 4
  }
};

export const mockPosts: Post[] = [
  {
    id: 'p1',
    authorId: 'user-456',
    authorName: 'Sato Haruna',
    authorAvatar: 'https://picsum.photos/seed/haruna/100',
    content: '今日は代々木公園でゴミ拾いボランティアを行いました！5人の新しい仲間と出会えて、心が温まる一日でした。 #調和 #社会貢献',
    timestamp: '1時間前',
    likes: 24,
    comments: 3,
    type: 'standard',
    location: '東京都 渋谷区'
  }
];

export const mockGroups: CommunityGroup[] = [
  {
    id: 'g1',
    name: 'Zen Gardeners',
    description: 'マインドフルネスな庭づくりを共有するグループ。',
    memberCount: 1240,
    coverImage: 'https://images.unsplash.com/photo-1558905648-3123be567d4b?auto=format&fit=crop&q=80&w=600',
    category: 'Lifestyle'
  }
];

export const mockBusinessPages: BusinessPage[] = [
  {
    id: 'b1',
    name: 'Green Leaf Cafe',
    category: 'Organic Food',
    rating: 4.8,
    location: '目黒区',
    acceptsWNP: true,
    logo: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&q=80&w=100'
  }
];

export const mockTransactions: WalletTransaction[] = [
  { id: 't1', date: '2023年10月26日', description: '中村 優太さんからギフト', amount: 500, type: 'gain' },
  { id: 't2', date: '2023年10月25日', description: '投稿への「いいね！」', amount: 10, type: 'gain' },
];

export const mockListings: Listing[] = [
  {
    id: 'l1',
    title: 'お庭のデザイン相談',
    description: '小さな都市型庭園の再デザインをお手伝いいただける方を探しています。',
    price: 150,
    category: 'Gardening, Design',
    imageUrl: 'https://images.unsplash.com/photo-1558905648-3123be567d4b?auto=format&fit=crop&q=80&w=600',
    author: 'Yuki Tanaka',
    authorAvatar: 'https://picsum.photos/seed/yuki/100'
  }
];
