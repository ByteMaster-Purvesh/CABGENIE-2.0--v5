# 🚖 Cabgenie 2.0

> A comprehensive, modern ride-hailing application built with a robust React/Vite frontend and a powerful Node.js/Express backend. Cabgenie delivers real-time tracking, AI-powered features, and seamless payment integration.

---

## 🎬 Demo Preview

![Cabgenie Demo](Frontend/public/demo.gif)

> This demo showcases the dynamic UI, real-time map tracking, and smooth transitions of the Cabgenie application. *(Add a demo.gif to your Frontend/public folder!)*

---

## 🚀 Project Overview

Cabgenie is a full-stack ride-hailing platform designed for performance and scalability. It features a modern, responsive frontend using React, Vite, and Tailwind CSS, paired with a secure Node.js backend. Real-time communication via Socket.io, AI integrations via Google Gemini, and seamless payments through Razorpay make it a complete ecosystem.

---

## 🛠 Features

- **⚛️ Modern Frontend:** React, Vite, TypeScript, and Shadcn UI components.
- **🌀 Stunning UI/UX:** Tailwind CSS, Framer Motion, GSAP, and Three.js for 3D elements.
- **🗺️ Real-Time Tracking:** Integration with `@react-google-maps/api` and `socket.io` for live location updates.
- **🤖 AI-Powered:** Gemini GenAI integration and Deepgram/Google Speech for voice features.
- **💳 Secure Payments:** Razorpay integration for seamless transactions.
- **🔒 Authentication & Security:** JWT-based auth and bcrypt password hashing.
- **⚡ High-Performance Backend:** Node.js, Express, and Redis caching.
- **🗄️ Database:** MongoDB with Mongoose for robust data modeling.

---

## 📁 Folder Structure

<details>
<summary>📁 <strong>Project Folder Structure</strong></summary>

```plaintext
CABGENIE 2.0 -v5/
│
├── Backend/                 # Node.js Express Server
│   ├── config/              # Server and database configurations
│   ├── controller/          # Route controllers (business logic)
│   ├── model/               # Mongoose database models
│   ├── routes/              # API route definitions
│   ├── services/            # Third-party integrations (Razorpay, AI, etc.)
│   ├── server.js            # Main backend entry point
│   └── package.json         # Backend dependencies
│
├── Frontend/                # React Vite Application
│   ├── public/              # Static assets and icons
│   ├── src/                 # React source files (components, pages, store)
│   ├── index.html           # HTML template
│   ├── vite.config.ts       # Vite configuration
│   ├── tailwind.config.ts   # Tailwind styling config
│   └── package.json         # Frontend dependencies
│
└── README.md                # Project documentation
```
</details> 


---

## ⚙️ Tech Stack

### Frontend
- **Framework:** React.js (TypeScript), Vite
- **Styling:** Tailwind CSS, Shadcn UI
- **Animations:** Framer Motion, GSAP
- **State Management:** Redux Toolkit, React Query
- **Maps & 3D:** React Google Maps API, React Three Fiber

### Backend
- **Framework:** Node.js, Express.js
- **Database:** MongoDB (Mongoose), Redis
- **Real-Time:** Socket.io
- **Integrations:** Razorpay, Google GenAI, ImageKit
- **Security:** JWT, Bcrypt

---

## 📦 Installation

```bash
# Clone the repository (if applicable)
git clone <your-repo-url>

# Navigate into the project
cd "CABGENIE 2.0 -v5"

# --- Setup Backend ---
cd Backend
npm install
# Create a .env file based on backend requirements
npm run dev

# --- Setup Frontend ---
# Open a new terminal tab/window
cd Frontend
npm install
# Create a .env file based on frontend requirements
npm run dev
```

---


# 🌐 Deployment

| Service       | Platform      |
| ------------- | ------------- |
| Frontend      | Vercel        |
| Backend       | Render        |
| Database      | MongoDB Atlas |
| Cache         | Redis Cloud   |
| Media Storage | ImageKit      |

---

# 👨‍💻 Author

## Purvesh Somwanshi

Full Stack Developer focused on scalable and AI-powered web applications.

🌐 GitHub: [https://github.com/ByteMaster-Purvesh](https://github.com/ByteMaster-Purvesh)

---

<div align="center">

### ⭐ Star the repository if you found it valuable

