# Stage 1: build Angulara
# Angular 15 wspiera Node 14/16/18 — przypięte do 18 (node:latest łamał build).
FROM node:18 AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build -- --output-path=dist/holiday-optimizer

# Stage 2: serwowanie przez nginx
FROM nginx:alpine

COPY --from=build /app/dist/holiday-optimizer /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
