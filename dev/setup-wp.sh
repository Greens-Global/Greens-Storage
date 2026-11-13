#!/usr/bin/env bash
# Sets up a throwaway local WordPress in .wp/ using SQLite (no MySQL needed) and
# links the theme from theme/greens-storage into it. Safe to re-run.
# Needs PHP 8.1+ on PATH with pdo_sqlite, sqlite3, mbstring, openssl, curl, gd, zip.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD
PORT=${PORT:-8080}
URL="http://localhost:$PORT"

mkdir -p .wp-tools
[ -f .wp-tools/wp-cli.phar ] || curl -sSL -o .wp-tools/wp-cli.phar \
  https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar
wp() { php "$ROOT/.wp-tools/wp-cli.phar" --path="$ROOT/.wp" "$@"; }

if [ ! -f .wp/wp-load.php ]; then
  wp core download --skip-content
fi

# SQLite drop-in so WordPress runs without a database server.
if [ ! -f .wp/wp-content/db.php ]; then
  mkdir -p .wp/wp-content/plugins .wp/wp-content/themes
  curl -sSL -o .wp-tools/sqlite.zip \
    https://downloads.wordpress.org/plugin/sqlite-database-integration.latest-stable.zip
  php -r '$z=new ZipArchive; $z->open($argv[1]); $z->extractTo($argv[2]);' \
    .wp-tools/sqlite.zip .wp/wp-content/plugins
  sed -e "s#{SQLITE_IMPLEMENTATION_FOLDER_PATH}#$ROOT/.wp/wp-content/plugins/sqlite-database-integration#" \
      -e 's#{SQLITE_PLUGIN}#sqlite-database-integration/load.php#' \
    .wp/wp-content/plugins/sqlite-database-integration/db.copy > .wp/wp-content/db.php
fi

if [ ! -f .wp/wp-config.php ]; then
  wp config create --dbname=wp --dbuser=wp --dbpass=wp --skip-check
  wp config set WP_DEBUG true --raw
  wp config set WP_ENVIRONMENT_TYPE local
fi

if ! wp core is-installed 2>/dev/null; then
  wp core install --url="$URL" --title="Greens Storage" \
    --admin_user=admin --admin_password=admin --admin_email=admin@example.com --skip-email
  wp rewrite structure '/%postname%/'
fi

# Link a folder from the repo into wp-content (a junction on Windows, a symlink elsewhere).
link() {
  [ -e "$2" ] && return
  case "$(uname -s)" in
    MINGW*|MSYS*|CYGWIN*)
      MSYS_NO_PATHCONV=1 cmd /c mklink /J "$(cygpath -w "$2")" "$(cygpath -w "$1")" >/dev/null ;;
    *) ln -s "$ROOT/$1" "$2" ;;
  esac
}
link theme/greens-storage .wp/wp-content/themes/greens-storage
link plugin/greens-storage-core .wp/wp-content/plugins/greens-storage-core

wp theme activate greens-storage >/dev/null
wp plugin activate greens-storage-core >/dev/null

echo "WordPress ready. Start it with: npm run wp   (then open $URL, admin: admin / admin)"
