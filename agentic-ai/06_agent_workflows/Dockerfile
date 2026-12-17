FROM node:24-alpine

WORKDIR /app
COPY package.json index.js ./

# tasks.json n'est pas copié dans l'image : il est monté au lancement dans /data.
WORKDIR /data
USER node

CMD ["node", "/app/index.js"]
