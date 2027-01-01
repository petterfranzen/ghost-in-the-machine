# The whole site for games.marblehouse.tech: every night's committed dist/, Vim Quest, the index and
# the crew pages. See hosting/README.md.
FROM --platform=$BUILDPLATFORM python:3.14-alpine@sha256:9d944bbbe74e157fd2489f44c5217fdf29c5edde90a11f1a99626570ae0ce193 AS build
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
