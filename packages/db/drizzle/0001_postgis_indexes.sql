-- PostGIS GiST spatial indexes for radius queries ("within 3 km of college/office")
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE INDEX IF NOT EXISTS properties_geo_gist_idx ON properties USING GIST (geo);
CREATE INDEX IF NOT EXISTS colleges_geo_gist_idx ON colleges_and_companies USING GIST (geo);
