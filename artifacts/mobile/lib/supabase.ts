import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "placeholder-anon-key";

export const SUPABASE_CONFIGURED = !!(
  process.env.EXPO_PUBLIC_SUPABASE_URL &&
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY &&
  !process.env.EXPO_PUBLIC_SUPABASE_URL.includes("placeholder")
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export type Profile = {
  id: string;
  email: string;
  display_name: string;
  username: string | null;
  bio: string | null;
  phone: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  avatar_url: string | null;
  is_verified: boolean;
  verification_status: "none" | "pending" | "approved" | "rejected";
  is_suspended: boolean;
  suspension_reason: string | null;
  suspension_expires_at: string | null;
  rating: number;
  review_count: number;
  created_at: string;
  wallet_balance: number;
  trust_score: number;
  verification_level: 1 | 2 | 3;
  language_preference: string;
  preferred_currency: string;
  is_admin: boolean;
  risk_score: number;
  warning_count: number;
  business_name: string | null;
  business_address: string | null;
  tax_id: string | null;
};

export type Product = {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  negotiable: boolean;
  category: string;
  subcategory: string | null;
  brand: string | null;
  condition: "new" | "like_new" | "good" | "fair" | "poor";
  quantity: number;
  tags: string[];
  country: string | null;
  region: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  delivery_available: boolean;
  pickup_available: boolean;
  status: "active" | "sold" | "archived" | "pending_review" | "rejected";
  images: string[];
  view_count: number;
  save_count: number;
  is_boosted: boolean;
  boost_expires_at: string | null;
  created_at: string;
  updated_at: string;
  seller?: Profile;
};

export type ChatMessage = {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  message_type: "text" | "image" | "product";
  product_id: string | null;
  is_read: boolean;
  created_at: string;
};

export type Chat = {
  id: string;
  buyer_id: string;
  seller_id: string;
  product_id: string | null;
  last_message: string | null;
  last_message_at: string | null;
  buyer?: Profile;
  seller?: Profile;
  product?: Product;
  unread_count?: number;
};

export type Notification = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string;
  data: Record<string, string> | null;
  is_read: boolean;
  created_at: string;
};

export type Review = {
  id: string;
  reviewer_id: string;
  seller_id: string;
  product_id: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer?: Profile;
};

export const CATEGORIES = [
  { id: "electronics", name: "Electronics", icon: "laptop-outline" },
  { id: "phones", name: "Phones", icon: "phone-portrait-outline" },
  { id: "fashion", name: "Fashion", icon: "shirt-outline" },
  { id: "home_garden", name: "Home & Garden", icon: "home-outline" },
  { id: "vehicles", name: "Vehicles", icon: "car-outline" },
  { id: "property", name: "Property", icon: "business-outline" },
  { id: "services", name: "Services", icon: "construct-outline" },
  { id: "jobs", name: "Jobs", icon: "briefcase-outline" },
  { id: "agriculture", name: "Agriculture", icon: "leaf-outline" },
  { id: "sports", name: "Sports", icon: "football-outline" },
  { id: "beauty", name: "Beauty", icon: "sparkles-outline" },
  { id: "pets", name: "Pets", icon: "paw-outline" },
  { id: "kids", name: "Kids", icon: "happy-outline" },
  { id: "furniture", name: "Furniture", icon: "bed-outline" },
  { id: "books", name: "Books", icon: "book-outline" },
  { id: "gaming", name: "Gaming", icon: "game-controller-outline" },
  { id: "computers", name: "Computers", icon: "desktop-outline" },
  { id: "industrial", name: "Industrial", icon: "cog-outline" },
  { id: "other", name: "Other", icon: "grid-outline" },
];

export const CURRENCIES: Record<string, { symbol: string; name: string }> = {
  USD: { symbol: "$", name: "US Dollar" },
  EUR: { symbol: "€", name: "Euro" },
  GBP: { symbol: "£", name: "British Pound" },
  KES: { symbol: "KSh", name: "Kenyan Shilling" },
  UGX: { symbol: "USh", name: "Ugandan Shilling" },
  NGN: { symbol: "₦", name: "Nigerian Naira" },
  ZAR: { symbol: "R", name: "South African Rand" },
  AED: { symbol: "د.إ", name: "UAE Dirham" },
  INR: { symbol: "₹", name: "Indian Rupee" },
  CAD: { symbol: "CA$", name: "Canadian Dollar" },
  AUD: { symbol: "A$", name: "Australian Dollar" },
  JPY: { symbol: "¥", name: "Japanese Yen" },
  GHS: { symbol: "GH₵", name: "Ghanaian Cedi" },
  TZS: { symbol: "TSh", name: "Tanzanian Shilling" },
  EGP: { symbol: "E£", name: "Egyptian Pound" },
  MAD: { symbol: "MAD", name: "Moroccan Dirham" },
};

export function formatPrice(
  amount: number,
  currency: string = "USD"
): string {
  const curr = CURRENCIES[currency];
  if (!curr) return `${amount}`;
  const fmt = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: currency === "JPY" || currency === "UGX" ? 0 : 0,
    maximumFractionDigits: currency === "JPY" || currency === "UGX" ? 0 : 2,
  }).format(amount);
  return `${curr.symbol}${fmt}`;
}

export type Order = {
  id: string;
  buyer_id: string;
  seller_id: string;
  product_id: string;
  amount: number;
  currency: string;
  commission: number;
  seller_amount: number;
  status: "pending" | "paid" | "failed" | "refunded";
  payment_method: "paypal" | "paystack" | "wallet";
  payment_id: string | null;
  paypal_order_id: string | null;
  created_at: string;
  updated_at: string;
};

export type Warning = {
  id: string;
  user_id: string;
  chat_id: string | null;
  message_id: string | null;
  reason: string;
  type: "phone_number" | "external_link" | "money_request" | "spam" | "scam";
  acknowledged: boolean;
  created_at: string;
};

export type BoostPayment = {
  id: string;
  user_id: string;
  product_id: string;
  tier: string;
  amount: number;
  paystack_ref: string | null;
  status: "pending" | "paid" | "failed";
  created_at: string;
};

export const BOOST_TIERS = [
  { id: "basic", name: "Basic", price: 0.5, days: 1, reach: "500 users", color: "#6B7280" },
  { id: "starter", name: "Starter", price: 2.0, days: 3, reach: "2,000 users", color: "#3B82F6" },
  { id: "growth", name: "Growth", price: 5.0, days: 7, reach: "7,500 users", color: "#10B981" },
  { id: "pro", name: "Pro", price: 10.0, days: 14, reach: "20,000 users", color: "#8B5CF6" },
  { id: "elite", name: "Elite", price: 20.0, days: 30, reach: "50,000 users", color: "#FF6B00" },
];
