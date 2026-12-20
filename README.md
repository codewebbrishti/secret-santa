# Secret Santa 🎅

### A smarter way to organize Secret Santa exchanges.

Secret Santa is a cloud-powered web application that makes organizing Christmas gift exchanges simple, secure, and enjoyable.

Create groups, invite friends, manage wishlists, track participation, and conduct randomized Secret Santa draws — all from one platform.

---

## Team

**Team Name:** Error 404

**Project:** Secret Santa

**YouTube Video Link:** 
https://youtu.be/oZCeyTmQiCA?si=E3YP4wugTgJFQF48

**Website Link:** https://codewebbrishti.github.io/secret-santa/
---

## Features

- User registration and login.
- Secure authentication using AWS Cognito.
- Create and manage Secret Santa groups.
- Join groups using invitation codes.
- Personal wishlist management.
- Track participant wishlist completion.
- Randomized Secret Santa assignments.
- Private recipient reveal.
- Cloud-powered backend infrastructure.

---

## Technology Stack

### Frontend

- HTML5
- CSS3
- JavaScript
- Vite
- AWS Amplify

### Backend and Cloud

- AWS Cognito
- AWS Lambda
- Amazon API Gateway
- Amazon DynamoDB

---

## Project Structure

```text
secret-santa/
├── assets/
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── auth.js
│   ├── aws-config.js
│   └── group.js
├── .github/
│   └── workflows/
│       └── deploy.yml
├── index.html
├── login.html
├── register.html
├── dashboard.html
├── create-group.html
├── my-groups.html
├── group.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

Clone the repository:

```bash
git clone https://github.com/codewebbrishti/secret-santa.git
cd secret-santa
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

---

## AWS Infrastructure

The application uses AWS cloud services for authentication, API handling, and persistent data storage.

- **Amazon Cognito:** User authentication.
- **AWS Lambda:** Serverless backend logic.
- **Amazon API Gateway:** API endpoints.
- **Amazon DynamoDB:** Application data storage.

---

## Deployment

The project is configured for automated deployment through GitHub Actions and GitHub Pages.

Every push to the `main` branch triggers the production build and deployment workflow.

---

## Team Error 404

Built with ❤️ for making Secret Santa exchanges easier, smarter, and more fun.
