# The whole site for games.marblehouse.tech: every night's committed dist/, Vim Quest, the index and
# the crew pages. See hosting/README.md.
FROM --platform=$BUILDPLATFORM python:3.15-alpine@sha256:13776e2caf0d34b5e76aedb7cec8682d4912b694e2cfda15ec7391124c1d211b AS build
WORKDIR /repo
COPY . .
RUN python3 hosting/build.py new /site /pages.conf

FROM nginx:1.31-alpine-slim@sha256:16e1ee2677b0d3bd86f318c5d92e53e77fd84ee60a51313f712b805367059865
COPY hosting/security-headers.conf /etc/nginx/security-headers.conf
COPY hosting/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /pages.conf /etc/nginx/conf.d/pages.conf
COPY --from=build /site /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1
