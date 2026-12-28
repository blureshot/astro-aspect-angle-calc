FROM node:20-alpine
LABEL org.opencontainers.image.source="https://github.com/blureshot/astro-aspect-angle-calc" \
      org.opencontainers.image.description="Ecliptic longitude, DMS, zodiac sign and aspect angle calculator with orbs. Offline CLI." \
      org.opencontainers.image.licenses="MIT"
WORKDIR /app
COPY package.json LICENSE ./
COPY bin ./bin
COPY src ./src
COPY examples ./examples
USER node
ENTRYPOINT ["node", "/app/bin/aspect-calc.js"]
CMD ["--help"]
