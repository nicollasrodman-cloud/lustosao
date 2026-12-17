-- Webmotors integration removed from the admin panel.
alter table public.lustosao_vehicles drop column if exists webmotors_data;
