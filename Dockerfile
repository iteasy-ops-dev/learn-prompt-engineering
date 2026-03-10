# Stage 1: Build
FROM node:18-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Build args for environment variables
ARG VITE_OPENAI_API_KEY
ARG VITE_OPENAI_DEFAULT_MODEL=gpt-4o-mini
ARG VITE_OPENAI_RESPONSE_TIMEOUT=120000
ARG VITE_OPENAI_MAX_RETRIES=3

ENV VITE_OPENAI_API_KEY=$VITE_OPENAI_API_KEY
ENV VITE_OPENAI_DEFAULT_MODEL=$VITE_OPENAI_DEFAULT_MODEL
ENV VITE_OPENAI_RESPONSE_TIMEOUT=$VITE_OPENAI_RESPONSE_TIMEOUT
ENV VITE_OPENAI_MAX_RETRIES=$VITE_OPENAI_MAX_RETRIES

RUN npm run build:prod

# Stage 2: Production
FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
