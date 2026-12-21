# MountainMate — Tour Management System
https://mountainmate-web-production.up.railway.app/

<p align="center">
  <img src="screenshots/homepage.png" alt="MountainMate Homepage" width="100%">
</p>

**Discover the Beauty of Pakistan.**

MountainMate is a full-stack Tour Management System developed to simplify travel planning and tour operations. It provides a centralized platform where customers can explore tours and destinations, make bookings, manage their profiles, and view payment history.

The system also provides dedicated dashboards for administrators and staff to manage different aspects of tour operations.

## Project Overview

MountainMate is designed around three main user roles:

- **Customer:** Explore tours and destinations, make bookings, manage profiles, submit reviews, and view payment history.
- **Admin:** Manage tours, destinations, customers, bookings, reviews, and payment records.
- **Staff:** Access booking records and manage booking-related operations and reviews.

## Key Features

- User registration and login.
- Role-based access for Admin, Staff, and Customer.
- Tour and destination browsing.
- Booking management.
- Customer profile management.
- Review submission and management.
- Payment management and payment history.
- Dedicated dashboards for different user roles.
- Database-driven operations.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4 |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Database Driver | mysql2 |
| Authentication | JSON Web Tokens (JWT) |
| Password Security | bcryptjs |
| API Communication | Axios, REST APIs |
| Frontend Routing | React Router |
| Development Tools | VS Code, MySQL Workbench, Git, GitHub |

## System Architecture

MountainMate follows a client-server architecture:

1. The frontend provides an interactive user interface using React.
2. Axios communicates with the backend through REST APIs.
3. Express.js handles incoming requests and routes them to controllers.
4. Backend controllers execute SQL queries using the MySQL database connection.
5. MySQL stores and retrieves application data.
6. The backend sends responses to the frontend.

## Database Information

The application uses MySQL as its relational database.

The database includes entities for:

- Users, Customers, and Staff
- Guides and Guide Languages
- Hotels, Room Types, and Rooms
- Drivers and Vehicles
- Destinations and Tours
- Tour Destinations and Discounts
- Bookings, Payments, and Reviews

The database setup script is maintained in:

`database/Tourdb_Final.sql`

## Security

- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected routes and role-based authorization.
- Environment variables for sensitive configuration.
- Rate limiting for authentication requests.

## Application Screenshots

### Tours Page

![MountainMate Tours](screenshots/tours.png)

### Customer Bookings

![Customer Bookings](screenshots/customerBookings.png)

### Admin Dashboard

![Admin Dashboard](screenshots/adminDashboard.png)

### Admin Payments

![Admin Payments](screenshots/adminPayments.png)

## Project Structure

```text
MountainMate/
├── backend/       # Express.js backend and REST APIs
├── frontend/      # React frontend application
├── database/      # MySQL database script
├── screenshots/   # Application screenshots
├── README.md
└── .gitignore
```

## Project Information

**Project Name:** MountainMate

**Project Type:** Full-Stack Tour Management System

**Domain:** Travel and Tourism

**Development:** University Database / Full-Stack Project

**Primary Technologies:** React, Node.js, Express.js, MySQL

---

*MountainMate — Discover the Beauty of Pakistan.*
