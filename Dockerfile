# Stage 1: build Angulara (21 wymaga Node >= 20.19 / 22.12)
FROM node:22 AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
# outputPath w angular.json: dist/holiday-optimizer (bez podkatalogu browser/)
RUN npm run build

# Stage 2: serwowanie przez nginx
FROM nginx:alpine

COPY --from=build /app/dist/holiday-optimizer /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
