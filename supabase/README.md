# Supabase-migraties

Uitvoeren via het Supabase-dashboard → SQL Editor, **in bestandsvolgorde** (0001 → 0002 → ...).
Altijd eerst op **plat-test**, daarna pas op **plat-prod**.

Na `0001_init.sql` en de eerste login: voeg jezelf toe aan `platform_admins`
en Ellen aan `dialect_admins` (zie de INSERT-voorbeelden onderaan de migratie;
user-id's staan in Authentication → Users).
