-- Buat tabel guest_messages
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
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table guest_messages enable row level security;

-- Create policy to allow anonymous/public inserts (so client/api can write messages)
create policy "Allow public insert access"
  on guest_messages for insert
  with check (true);

-- Create policy to allow public read access (so clients can view the messages)
create policy "Allow public read access"
  on guest_messages for select
  using (true);

-- Create policy to allow public update access (so clients/api can update reaction counts)
create policy "Allow public update access"
  on guest_messages for update
  using (true)
  with check (true);
