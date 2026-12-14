#!/bin/sh
set -a
. /tmp/local.env
set +a
cd /root/Sentry
P=$(python3 -c "import glob;print(glob.glob('build/server/nodejs_*/index.js')[0])")
export PORT=3311
exec npx react-router-serve "$P"
