alter table public.competitors add column if not exists logo_storage_path text, add column if not exists logo_updated_at timestamptz;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('company-logos','company-logos',false,1048576,array['image/png','image/webp','image/jpeg'])
on conflict (id) do nothing;
