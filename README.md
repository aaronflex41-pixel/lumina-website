# Lumina EdTech Website

This repository contains the marketing website, user portal, and admin dashboard for Lumina Educational Technology.

## Stack
- HTML5, CSS3, ES6 JavaScript
- Bootstrap 5 (Styling & Layout)
- AOS (Scroll Animations)
- Firebase (Auth, Firestore Database, Storage, Hosting)

## Setup
1. **Firebase Configuration**: The current `js/firebase-config.js` is set to "development mode". The app falls back to localStorage if Firebase credentials aren't provided. Update `firebaseConfig` with your production keys to activate live data.
2. **Hosting**: Run `firebase deploy` to deploy the app to Firebase Hosting.
3. **Local Testing**: You can run the app locally using any static file server like Live Server (VS Code) or `npx serve`.

## Features
- Complete landing and feature pages with a premium aesthetic.
- Dark/Light Mode toggle.
- Secure Payment verification and proof upload interface.
- Booking and Partnership forms.
- Full Admin Dashboard (`/admin/index.html`) to manage statistics, approvals, and content.
