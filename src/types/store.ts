export interface ProductSpec {
  label: string;
  value: string;
}

export interface ColorVariation {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category_id: string | null;
  category_name: string;
  short_description: string;
  description: string;
  specs: ProductSpec[];
  images: string[];
  original_price: number;
  promo_price: number | null;
  stock_quantity: number;
  in_stock: boolean;
  color_variations: ColorVariation[];
  model_variations: string[];
  is_featured: boolean;
  is_published: boolean;
  promo_badge: string;
  whatsapp_custom_number: string;
  whatsapp_custom_message: string;
  display_order: number;
  views_count: number;
  whatsapp_clicks_count: number;
  created_at?: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  icon_name: string;
  accent_bg: string;
  display_order: number;
  is_active: boolean;
  created_at?: string;
}

export interface Banner {
  id: string;
  title: string;
  highlight_text: string;
  subtitle: string;
  kicker: string;
  cta_text: string;
  cta_link: string;
  secondary_cta_text: string;
  secondary_cta_link: string;
  discount_badge: string;
  desktop_image_url: string;
  mobile_image_url: string;
  background_color: string;
  text_color: string;
  button_color: string;
  text_position: 'left' | 'center' | 'right';
  display_order: number;
  is_active: boolean;
  placement: 'hero' | 'mid_promo';
  created_at?: string;
}

export interface Review {
  id: string;
  product_id: string;
  customer_name: string;
  rating: number;
  comment: string;
  admin_reply: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface NavMenuItem {
  id: string;
  label: string;
  target: string;
}

export type SectionType =
  | 'hero'
  | 'benefits'
  | 'categories'
  | 'featured_products'
  | 'promo_banner'
  | 'split_promos'
  | 'why_choose_us'
  | 'faq_policies'
  | 'newsletter_cta';

export interface SectionConfig {
  id: string;
  type: SectionType;
  label: string;
  enabled: boolean;
  padding_y: 'compact' | 'normal' | 'spacious';
  bg_color: string;
  title: string;
  subtitle: string;
  cta_text: string;
  cta_link: string;
  extra_image_url?: string;
  secondary_title?: string;
  secondary_subtitle?: string;
  secondary_cta_text?: string;
  secondary_image_url?: string;
}

export interface VisualSettings {
  store_name: string;
  store_tagline: string;
  logo_url: string;
  logo_height: number;
  logo_position: 'left' | 'center';
  favicon_url: string;
  primary_color: string;
  secondary_color: string;
  background_color: string;
  text_color: string;
  button_color: string;
  font_display: 'Outfit' | 'Plus Jakarta Sans' | 'Manrope' | 'DM Sans';
  font_body: 'Plus Jakarta Sans' | 'DM Sans' | 'Manrope';
  border_radius: 'sharp' | 'medium' | 'rounded' | 'pill';
  carousel_speed_ms: number;
  top_bar_enabled: boolean;
  top_bar_text: string;
  header_sticky: boolean;
  nav_menu: NavMenuItem[];
  card_style: {
    show_rating: boolean;
    show_brand: boolean;
    show_discount_badge: boolean;
    show_whatsapp_quick: boolean;
    image_bg: string;
  };
  footer_description: string;
  footer_copyright: string;
  sections: SectionConfig[];
}

export interface VisualHistoryEntry {
  id: string;
  label: string;
  saved_at: string;
  snapshot: VisualSettings;
}

export interface WhatsAppButtonOverride {
  id: string;
  label: string;
  custom_number: string;
  custom_message: string;
}

export interface WhatsAppSettings {
  main_number: string;
  auto_sync_buttons: boolean;
  greeting_message: string;
  checkout_template: string;
  floating_enabled: boolean;
  floating_text: string;
  floating_color: string;
  floating_position: 'bottom-right' | 'bottom-left';
  product_button_text: string;
  product_button_color: string;
  button_overrides: WhatsAppButtonOverride[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface GeneralSettings {
  business_name: string;
  address: string;
  service_hours: string;
  phone_display: string;
  contact_email: string;
  instagram_url: string;
  facebook_url: string;
  youtube_url: string;
  tiktok_url: string;
  reviews_enabled: boolean;
  delivery_info: string;
  store_policies: string;
  faqs: FaqItem[];
  seo_title: string;
  seo_description: string;
  og_image_url: string;
}

export interface AnalyticsSummary {
  total_products: number;
  in_stock_products: number;
  out_of_stock_products: number;
  total_reviews: number;
  pending_reviews: number;
  total_views: number;
  total_whatsapp_clicks: number;
  top_products: Array<{
    id: string;
    name: string;
    views_count: number;
    whatsapp_clicks_count: number;
    promo_price: number | null;
    original_price: number;
  }>;
  daily_series: Array<{
    date: string;
    views: number;
    whatsapp_clicks: number;
  }>;
}

export interface AuditLog {
  id: string;
  admin_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface CartItem {
  key: string;
  product_id: string;
  name: string;
  slug: string;
  image: string;
  unit_price: number;
  original_price: number;
  selected_color: string;
  selected_model: string;
  quantity: number;
  whatsapp_custom_number?: string;
}

export interface StoreBootstrapResponse {
  configured: boolean;
  products: Product[];
  categories: Category[];
  banners: Banner[];
  reviews: Review[];
  visualSettings: VisualSettings;
  whatsappSettings: WhatsAppSettings;
  generalSettings: GeneralSettings;
}
