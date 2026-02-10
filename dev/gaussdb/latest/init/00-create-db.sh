#!/bin/bash
# Configure GaussDB for md5 authentication (compatible with pg library)
# GaussDB's native sha256 auth is NOT compatible with the pg npm library.

# Replace sha256 with md5 in pg_hba.conf for remote connections
sed -i 's/host all all 0.0.0.0\/0 sha256/host all all 0.0.0.0\/0 md5/' "$PGDATA/pg_hba.conf"

# Reload configuration
gs_ctl reload -D "$PGDATA"
sleep 1

# Now create the sequelize_test database with A compatibility mode
# Note: enmotech/opengauss image uses 'omm' as the superuser
gsql -d postgres -U omm -W "$GS_PASSWORD" <<'EOF'
CREATE DATABASE sequelize_test DBCOMPATIBILITY 'A';
GRANT ALL PRIVILEGES ON DATABASE sequelize_test TO sequelize_test;
ALTER USER sequelize_test SYSADMIN;
EOF

# Create UUID compatibility functions in sequelize_test database
# OpenGauss does not ship with the uuid-ossp extension, so we create
# compatibility wrappers using md5-based UUID generation.
gsql -d sequelize_test -U omm -W "$GS_PASSWORD" <<'UUIDEOF'
CREATE OR REPLACE FUNCTION uuid_generate_v4() RETURNS uuid AS $$
BEGIN
  RETURN md5(random()::text || clock_timestamp()::text)::uuid;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION uuid_generate_v1() RETURNS uuid AS $$
BEGIN
  RETURN md5(random()::text || clock_timestamp()::text)::uuid;
END;
$$ LANGUAGE plpgsql;
UUIDEOF

echo "GaussDB initialization complete: sequelize_test database created with A compatibility mode, md5 auth enabled, UUID functions installed"
