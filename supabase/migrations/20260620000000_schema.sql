-- 1. Create guest_messages table
create table guest_messages (
  id uuid default gen_random_uuid() primary key,
  guest_id text not null,
  name text not null,
  original_message text,
  clean_message text,
  type text not null default 'text',
  audio_url text,
  category text not null,
  allowed boolean not null default true,
  reason text,
  reactions jsonb not null default '{"love": 0, "pray": 0, "celebrate": 0}'::jsonb,
  reply text,
  ai_status text not null default 'pending',
  retry_count integer not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table guest_messages enable row level security;

-- Create policies for guest_messages table
create policy "Allow public insert access"
  on guest_messages for insert
  with check (true);

create policy "Allow public read access"
  on guest_messages for select
  using (true);

create policy "Allow public update access"
  on guest_messages for update
  using (true)
  with check (true);

-- 2. Create a public storage bucket for guest audios
insert into storage.buckets (id, name, public)
values ('guest-audios', 'guest-audios', true)
on conflict (id) do nothing;

-- Allow public/anonymous uploads to the guest-audios bucket
create policy "Allow public upload to guest-audios bucket"
on storage.objects for insert
with check (
  bucket_id = 'guest-audios'
);

-- Allow public/anonymous reads from the guest-audios bucket
create policy "Allow public read from guest-audios bucket"
on storage.objects for select
using (
  bucket_id = 'guest-audios'
);
