-- 1. Create a public storage bucket for guest audios
insert into storage.buckets (id, name, public)
values ('guest-audios', 'guest-audios', true)
on conflict (id) do nothing;

-- 2. Allow public/anonymous uploads to the guest-audios bucket
create policy "Allow public upload to guest-audios bucket"
on storage.objects for insert
with check (
  bucket_id = 'guest-audios'
);

-- 3. Allow public/anonymous reads from the guest-audios bucket
create policy "Allow public read from guest-audios bucket"
on storage.objects for select
using (
  bucket_id = 'guest-audios'
);
