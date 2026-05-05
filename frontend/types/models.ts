export type UserRole = 'buyer' | 'artist' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  username?: string;
  role: UserRole;
  avatar?: string;
  bio?: string;
  governorate?: string;
  phone?: string;
  is_active: boolean;
  email_verified_at?: string | null;
  google_id?: string;
  created_at: string;
  artist_profile?: ArtistProfile;
}

export interface ArtistProfile {
  id: number;
  user_id: number;
  display_name: string;
  bio?: string;
  craft_description?: string;
  specialties?: string[];
  city?: string;
  cover_image?: string;
  commission_status: 'open' | 'closed';
  average_rating: number;
  total_reviews: number;
  total_sales: number;
  is_verified: boolean;
  user?: User;
}

export type LocalizedString = { ar: string; en: string };

export interface Category {
  id: number;
  slug: string;
  name: LocalizedString;
  icon?: string;
  parent_id?: number;
  children?: Category[];
}

export interface ProductImage {
  id: number;
  url: string;
  is_primary: boolean;
}

export type ProductStatus = 'draft' | 'active' | 'out_of_stock' | 'archived';

export interface Product {
  id: number;
  artist_id: number;
  category_id: number;
  title: string;
  description?: string;
  price: number;
  stock: number;
  status: ProductStatus;
  average_rating: number;
  total_reviews: number;
  sales_count: number;
  images?: ProductImage[];
  category?: Category;
  artist?: User;
  created_at: string;
}

export interface CartProduct {
  id: number;
  title: string;
  price: number;
  stock: number;
  status: ProductStatus;
  primary_image?: string;
  artist?: {
    id: number;
    name: string;
    username?: string;
  };
  category?: {
    id: number;
    slug: string;
    name: LocalizedString | string;
  };
}

export interface CartItem {
  id: number;
  product_id: number;
  quantity: number;
  subtotal: number;
  product?: CartProduct;
}

export interface Cart {
  id: number;
  items: CartItem[];
  items_count: number;
  total: number;
}

export type OrderStatus = 'placed' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type PaymentMethod = 'stripe' | 'paypal' | 'cod';

export interface OrderItem {
  id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  product?: Product;
}

export interface Order {
  id: number;
  order_number: string;
  buyer_id: number;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  total_egp: number;
  shipping_address?: Record<string, string>;
  items?: OrderItem[];
  created_at: string;
}

export interface ProductReview {
  id: number;
  buyer_id: number;
  product_id: number;
  rating: number;
  comment?: string;
  buyer?: User;
  created_at: string;
}

export type ServiceStatus = 'active' | 'paused';

export interface ServiceImage {
  path: string;
  url: string;
}

export interface ArtistService {
  id: number;
  artist_id: number;
  category_id?: number;
  title: string;
  description?: string;
  price_min: number;
  price_max?: number;
  delivery_days: number;
  revision_limit: number;
  tags?: string[];
  status: ServiceStatus;
  total_orders: number;
  average_rating?: number;
  total_reviews?: number;
  images?: ServiceImage[];
  category?: Category;
  artist?: User & {
    commission_status?: 'open' | 'closed';
    specialties?: string[];
    average_rating?: number;
    total_reviews?: number;
  };
  created_at: string;
}

export type CommissionStatus = 'pending' | 'negotiating' | 'accepted' | 'declined' | 'in_progress' | 'delivered' | 'revision_requested' | 'completed' | 'disputed' | 'cancelled';

export interface CommissionRequest {
  id: number;
  buyer_id: number;
  artist_id: number;
  service_id?: number;
  service?: { id: number; title: string };
  title: string;
  description?: string;
  budget_min?: number;
  budget_max?: number;
  deadline?: string;
  status: CommissionStatus;
  agreed_price?: number;
  delivery_file?: string;
  buyer?: User;
  artist?: User;
  negotiations?: CommissionNegotiation[];
  created_at: string;
}

export interface CommissionNegotiation {
  id: number;
  commission_id: number;
  sender_id: number;
  proposed_price?: number;
  message?: string;
  created_at: string;
}

export interface Conversation {
  id: number;
  type?: 'direct' | 'commission' | 'order';
  reference_id?: number;
  subject?: string | null;
  buyer_id: number;
  artist_id: number;
  last_message_at?: string;
  buyer?: User;
  artist?: User;
  last_message?: Message;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  body?: string;
  sender?: User;
  attachments?: MessageAttachment[];
  created_at: string;
}

export interface MessageAttachment {
  id: number;
  file_path: string;
  original_name: string;
  mime_type: string;
}

export interface Wallet {
  id: number;
  artist_id: number;
  available_balance: number;
  pending_balance: number;
}

export type WalletTxType = 'credit' | 'debit' | 'hold' | 'release' | 'commission';

export interface WalletTransaction {
  id: number;
  wallet_id: number;
  type: WalletTxType;
  amount: number;
  description?: string;
  created_at: string;
}

export interface WithdrawalRequest {
  id: number;
  wallet_id: number;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface RefundRequest {
  id: number;
  order_id?: number;
  commission_id?: number;
  buyer_id: number;
  reason_category: string;
  description?: string;
  status: 'open' | 'admin_review' | 'approved' | 'rejected';
  admin_note?: string;
  resolved_at?: string;
  created_at: string;
  order?: { id: number; order_number: string; total_egp: number };
  commission?: { id: number; title: string };
}

export interface AppNotification {
  id: number;
  user_id: number;
  type: string;
  data: {
    title?: string;
    body?: string;
    [key: string]: unknown;
  };
  read_at?: string;
  created_at: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
