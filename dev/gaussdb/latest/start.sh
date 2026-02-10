#!/usr/bin/env bash
set -Eeuxo pipefail # https://vaneyckt.io/posts/safer_bash_scripts_with_set_euxo_pipefail/
cd -P -- "$(dirname -- "${BASH_SOURCE[0]}")" # https://stackoverflow.com/a/17744637

docker compose -p sequelize-gaussdb-latest down --remove-orphans
docker compose -p sequelize-gaussdb-latest up -d

./../../wait-until-healthy.sh sequelize-gaussdb-latest

DIALECT=gaussdb ts-node ../../check-connection.ts

# Note: OpenGauss extension support may be limited compared to PostgreSQL.
# We attempt to create common extensions; failures are tolerated.
docker exec sequelize-gaussdb-latest \
   bash -c "export LD_LIBRARY_PATH=/usr/local/opengauss/lib:\$LD_LIBRARY_PATH && /usr/local/opengauss/bin/gsql -d sequelize_test -U sequelize_test -W Sequelize_test@123 -c 'CREATE EXTENSION IF NOT EXISTS hstore;'" || true
