// Ditulis manual agar sinkron dengan supabase/migrations/0001_init.sql.
// (Opsional: ganti dengan hasil `supabase gen types typescript`.)

export type Profile = {
  id: string;
  email: string | null;
  nama: string | null;
  target_khatam_hari: number;
  khatam_mulai: string | null;
  created_at: string;
}

export type DailyProgress = {
  id: number;
  user_id: string;
  hijri_date: string; // 'YYYY-MM-DD' berisi angka Hijriah, mis. '1448-09-01'
  task_id: string;
  completed: boolean;
  updated_at: string;
}

export type KhatamLog = {
  id: number;
  user_id: string;
  log_date: string; // tanggal Masehi 'YYYY-MM-DD'
  juz: number;
  halaman: number;
  ayat: number | null;
  created_at: string;
}

export type TadabburJournal = {
  id: number;
  user_id: string;
  day_number: number;
  reflection: string;
  created_at: string;
}

export type Streak = {
  user_id: string;
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
}

export type HijriMonthRow = {
  year: number;
  month: number;
  name: string;
  start_gregorian: string; // 'YYYY-MM-DD'
  length: number;
  confirmed: boolean;
  updated_at: string;
};

export type AppSettingsRow = {
  id: number;
  max_users: number;
  registration_enabled: boolean;
  announcement: string;
  admin_contact: string;
  premium_info: string;
  premium_url: string;
  updated_at: string;
};

export type SubscriptionRow = { user_id: string; premium_until: string; updated_at: string };
export type CustomTrackerRow = { id: number; user_id: string; label: string; created_at: string };
export type TadabburContentRow = { day_number: number; data: unknown; updated_at: string };

export type RedeemResult = {
  status: 'ok' | 'invalid' | 'used' | 'rate_limited' | 'unauthenticated';
  premium_until?: string;
};
export type AdminCodeRow = {
  id: number;
  code: string;
  duration_days: number;
  note: string;
  created_at: string;
  used_at: string | null;
  used_by_email: string | null;
};
export type AdminPremiumRow = { user_id: string; email: string | null; nama: string | null; premium_until: string };

export type AdminStats = {
  total_users: number;
  new_7d: number;
  active_7d: number;
  db_mb: number;
  premium_active: number;
  codes_unused: number;
};

export type GroupActionResult = {
  status: string;
  id?: string;
  name?: string;
  invite_code?: string;
};
export type MyGroupRow = {
  id: string;
  name: string;
  role: 'owner' | 'member';
  created_at: string;
  share_progress: boolean;
  member_count: number;
  invite_code: string | null;
};
export type GroupMemberProgress = {
  user_id: string;
  role: 'owner' | 'member';
  joined_at: string;
  share_progress: boolean;
  is_me: boolean;
  nama: string;
  current_streak: number | null;
  last_active_date: string | null;
  khatam_pos: number | null;
  pages_today: number | null;
  target_days: number | null;
  khatam_mulai: string | null;
  reflections: number | null;
};

type Table<Row, Insert> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, { id: string; email?: string | null; nama?: string | null; target_khatam_hari?: number; khatam_mulai?: string | null }>;
      daily_progress: Table<DailyProgress, { user_id: string; hijri_date: string; task_id: string; completed?: boolean }>;
      khatam_log: Table<KhatamLog, { user_id: string; log_date: string; juz: number; halaman: number; ayat?: number | null }>;
      tadabbur_journal: Table<TadabburJournal, { user_id: string; day_number: number; reflection: string }>;
      hijri_months: Table<HijriMonthRow, { year: number; month: number; name: string; start_gregorian: string; length: number; confirmed?: boolean; updated_at?: string }>;
      app_settings: Table<AppSettingsRow, { id?: number; max_users?: number; registration_enabled?: boolean; announcement?: string; admin_contact?: string; premium_info?: string; premium_url?: string; updated_at?: string }>;
      subscriptions: Table<SubscriptionRow, { user_id: string; premium_until: string; updated_at?: string }>;
      custom_trackers: Table<CustomTrackerRow, { user_id: string; label: string }>;
      tadabbur_content: Table<TadabburContentRow, { day_number: number; data: unknown; updated_at?: string }>;
      streaks: Table<Streak, { user_id: string; current_streak?: number; longest_streak?: number; last_active_date?: string | null }>;
    };
    Views: Record<string, never>;
    Functions: {
      registration_open: { Args: Record<string, never>; Returns: boolean };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      admin_stats: { Args: Record<string, never>; Returns: AdminStats };
      is_premium: { Args: Record<string, never>; Returns: boolean };
      redeem_activation_code: { Args: { p_code: string }; Returns: RedeemResult };
      admin_generate_codes: { Args: { p_count: number; p_days: number; p_note: string }; Returns: string[] };
      admin_list_codes: { Args: { p_limit: number }; Returns: AdminCodeRow[] };
      admin_delete_code: { Args: { p_id: number }; Returns: boolean };
      admin_grant_premium: { Args: { p_email: string; p_days: number }; Returns: string };
      admin_revoke_premium: { Args: { p_email: string }; Returns: boolean };
      admin_list_premium: { Args: Record<string, never>; Returns: AdminPremiumRow[] };
      create_group: { Args: { p_name: string }; Returns: GroupActionResult };
      join_group: { Args: { p_code: string }; Returns: GroupActionResult };
      my_groups: { Args: Record<string, never>; Returns: MyGroupRow[] };
      group_progress: { Args: { p_group: string; p_today: string }; Returns: GroupMemberProgress[] };
      leave_group: { Args: { p_group: string }; Returns: GroupActionResult };
      remove_group_member: { Args: { p_group: string; p_user: string }; Returns: GroupActionResult };
      delete_group: { Args: { p_group: string }; Returns: GroupActionResult };
      regenerate_invite: { Args: { p_group: string }; Returns: GroupActionResult };
      set_group_sharing: { Args: { p_group: string; p_share: boolean }; Returns: GroupActionResult };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
