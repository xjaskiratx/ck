# Chaman Knit — Luxury Wholesale & Private Label MERN Platform

An enterprise-grade, luxury wholesale knitwear showcase and Request for Quote (RFQ) inquiry portal for **Chaman Knitwear**, Ludhiana, India. Built with a full-stack MERN architecture featuring continuous smooth scrolling, physics-based UI, and an interactive lookbook catalog.

---

## 🏛 Architecture Overview

* **Frontend (`/client`)**: React 18, Vite, Lenis smooth scrolling engine, Matter.js 2D physics tag canvas, responsive video backdrop with dynamic blur-scrubbing.
* **Backend (`/server`)**: Node.js & Express REST API, MongoDB Mongoose data schemas (`Product`, `Inquiry`), in-memory catalog mock fallback for offline resilience.
* **Orchestration**: Root npm workspace coordinating concurrent dual-tier development.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Start Local Development
Runs Express backend (`localhost:5001`) and Vite frontend (`localhost:5173`) concurrently:
```bash
npm run dev
```

### 3. Build for Production
```bash
npm run client:build
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health status check |
| `GET` | `/api/products` | Retrieve catalog with optional `?category=men\|women\|kids` filter |
| `POST` | `/api/inquiries` | Submit wholesale sample inquiry and buyer quote request |
