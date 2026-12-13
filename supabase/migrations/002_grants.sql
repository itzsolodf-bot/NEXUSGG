-- ═══════════════════════════════════════════════════════════════════════════
-- NexusGG — Data API grants
-- Needed when the Supabase project was created with "Grant API access to new
-- tables automatically" turned off. Row-Level Security (001) still decides
-- which rows each role can see; these grants only expose the tables to the API.
-- ═══════════════════════════════════════════════════════════════════════════

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables    in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
