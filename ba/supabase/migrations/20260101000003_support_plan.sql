alter table public.profiles
  add column if not exists personal_motivation text,
  add column if not exists trusted_phone text;
