
export enum AppView {
  LANDING = 'landing',
  DASHBOARD = 'dashboard',
  MARKETPLACE = 'marketplace',
  WALLET = 'wallet',
  SYSTEM = 'system',
  SETTINGS = 'settings',
  PROFILE = 'profile',
  COMMUNITY = 'community'
}

export interface PrivacyLevels {
  marketplace: number; // 1-5
  community: number;   // 1-5
  friends: number;     // 1-5
  groups: number;      // 1-5
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  nickname?: string;
  bio: string;
  personaBio?: string;
  avatarUrl: string;
  personaAvatarUrl?: string;
  wnpBalance: number;
  ontBalance: number;
  karmaScore: number;
  honorPoints: number;
  role: string;
  privacySettings: PrivacyLevels;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  timestamp: string;
  likes: number;
  comments: number;
  type: 'standard' | 'news' | 'alert';
  location?: string;
  moderationStatus?: 'pending' | 'flagged' | 'safe' | 'removed';
}

export interface FlaggedContent {
  id: string;
  postId: string;
  authorId: string; // Added to track who is being reported
  content: string;
  reason: string;
  flaggedBy: string;
  flaggedById: string; // Added to track who is reporting
  timestamp: string;
  aiStatus: 'reviewing' | 'decided' | 'escalated';
  aiDecision?: 'safe' | 'remove' | 'escalate';
  aiReasoning?: string;
}

export interface CommunityGroup {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  coverImage: string;
  category: string;
}

export interface BusinessPage {
  id: string;
  name: string;
  category: string;
  rating: number;
  location: string;
  acceptsWNP: boolean;
  logo: string;
}

export interface DisasterAlert {
  id: string;
  type: 'Earthquake' | 'Tsunami' | 'Weather';
  severity: 'Critical' | 'Warning' | 'Advisory';
  location: string;
  message: string;
  time: string;
  details?: string;
  actions?: string[];
  sources?: { name: string, url: string }[];
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  author: string;
  authorAvatar: string;
}

export interface WalletTransaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'gain' | 'loss';
}
