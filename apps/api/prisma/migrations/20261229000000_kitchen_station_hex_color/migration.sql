-- A52: station colours become `#rrggbb` so shops can pick any colour, not only five token names.

UPDATE "kitchen_stations"
SET "color" = CASE "color"
  WHEN 'accent' THEN '#3e63dd'
  WHEN 'success' THEN '#2e9e5b'
  WHEN 'warning' THEN '#d36e1e'
  WHEN 'danger' THEN '#d6343a'
  WHEN 'neutral' THEN '#636a76'
  ELSE '#3e63dd'
END
WHERE "color" !~ '^#[0-9a-f]{6}$';

ALTER TABLE "kitchen_stations"
  ADD CONSTRAINT "ck_kitchen_stations_color_hex" CHECK ("color" ~ '^#[0-9a-f]{6}$');
