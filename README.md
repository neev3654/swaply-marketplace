# Swaply — Student Marketplace

A full-stack React Native mobile marketplace where students can buy, sell, exchange, and give away second-hand items like textbooks, electronics, furniture, stationery, and more.

## Tech Stack

### Frontend
- React Native with Expo (SDK 58)
- Expo Router (file-based routing)
- TypeScript
- Context API & React Hooks
- Axios

### Backend
- Node.js with Express.js
- MongoDB Atlas with Mongoose
- JWT Authentication
- Cloudinary (image uploads)
- REST API (`/api/v1`)

## Project Structure

```
swaply-marketplace/
├── mobile/          # React Native Expo app
├── server/          # Express.js REST API
├── README.md
├── PROJECT_PROGRESS.md
└── .gitignore
```

## Getting Started

### Prerequisites
- Node.js 20+ and npm 10+
- MongoDB Atlas cluster
- Cloudinary account
- Expo Go app (on your Android device)

### Backend Setup

```bash
cd server
npm install
cp .env.example .env
# Fill in your environment variables
npm run dev
```

### Frontend Setup

```bash
cd mobile
npm install
cp .env.example .env
# Set EXPO_PUBLIC_API_URL to your backend URL
npx expo start
```

### Physical Device Testing

1. Connect your phone and laptop to the same Wi-Fi network.
2. Set `EXPO_PUBLIC_API_URL` in `mobile/.env` to your laptop's local IP (e.g., `http://192.168.1.100:5000`).
3. Run `npx expo start` and scan the QR code with Expo Go.

## License

This project is part of a university submission and professional portfolio.
