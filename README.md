# Equipment Management System

Web-based equipment management system for tracking and managing equipment inventory across multiple sites (DUID).

## Features

- 🔐 **Authentication** - Secure login for admin and field users
- 📍 **Site Management** - Browse and manage all DUID sites
- ✅ **SN Validation** - Automatic serial number matching across ISC and Network data
- 📝 **Field Quantity Adjustments** - Field users can report actual quantities found on-site (NEW!)
- 📤 **Excel Data Import** - Admins can import ISC/Network data from Excel files (NEW!)
- 🔄 **Equipment Borrowing** - Smart recommendations for borrowing equipment from other POs
- 📊 **Real-time Dashboard** - Statistics and discrepancy tracking
- ⚠️ **Discrepancy Reports** - Detect AUTO-SWAP, NOT_FOUND, and ISC_ONLY issues

## Installation & Setup

### Prerequisites
- Node.js 18+ installed
- npm or yarn package manager

### Backend Setup

```bash
cd backend
npm install
npm run init-db
node scripts/mockData.js
npm run dev
```

Backend will run on `http://localhost:5000`

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend will run on `http://localhost:3000`

## Demo Credentials

- **Admin**: username `admin`, password `admin123`
- **Field User**: username `field`, password `field123`

## Mock Data

The system includes mock data simulating:
- 3 DUID sites (Bangkok x2, Chiang Mai x1)
- 6 Purchase Orders
- Equipment with intentional shortage scenarios (need borrowing)
- AUTO-SWAP scenario (equipment at wrong node)
- ISC and Network data for SN matching

## Usage

1. **Login** with demo credentials
2. **Dashboard** - View overall statistics
3. **Sites** - Browse DUID sites
4. **Site Detail** - View equipment for specific DUID
5. **Run SN Validation** - Match serial numbers across sources
6. **Field Users: Submit Quantity Adjustments** - Report actual quantities found on-site (NEW!)
7. **Field Users: My Adjustments** - Track adjustment request status (NEW!)
8. **Admin: Field Requests** - Approve/reject quantity adjustments (NEW!)
9. **Admin: Data Import** - Import ISC/Network data from Excel (NEW!)
10. **Admin: Find Borrow** - Get recommendations when equipment is short
11. **Admin: Borrowing** - Approve/manage borrowing requests
12. **Admin: Reports** - View discrepancy reports

## Technology Stack

**Backend:**
- Node.js + Express
- SQLite database
- JWT authentication
- bcryptjs for password hashing

**Frontend:**
- Next.js (React)
- TypeScript
- Tailwind CSS
- Axios for API calls

## Project Structure

```
equipment-management-system/
├── backend/
│   ├── server.js           # Main Express server
│   ├── db.js               # Database connection
│   ├── routes/             # API routes
│   ├── middleware/         # Auth middleware
│   └── scripts/            # Database initialization
├── frontend/
│   ├── pages/              # Next.js pages
│   ├── components/         # React components
│   ├── lib/                # API client
│   ├── hooks/              # Custom hooks
│   └── styles/             # Global CSS
└── README.md
```

## API Endpoints

**Authentication:**
- `POST /api/auth/login` - User login

**Site Management:**
- `GET /api/duid` - List all sites
- `GET /api/duid/:duid/equipment` - Get equipment for site

**Serial Number Matching:**
- `POST /api/match/validate` - Run SN validation

**Field Adjustments (NEW!):**
- `POST /api/field-adjustments/submit` - Submit quantity adjustment request
- `GET /api/field-adjustments/my-requests` - View own requests (Field users)
- `GET /api/field-adjustments/all` - View all requests (Admin)
- `PUT /api/field-adjustments/:id/review` - Approve/reject (Admin)

**Admin Data Import (NEW!):**
- `POST /api/admin/preview` - Preview Excel data
- `POST /api/admin/import/isc` - Import ISC data
- `POST /api/admin/import/network` - Import Network data
- `DELETE /api/admin/clear/isc` - Clear ISC data
- `DELETE /api/admin/clear/network` - Clear Network data
- `GET /api/admin/stats` - Get data statistics

**Equipment Borrowing:**
- `GET /api/borrow/recommendations/:duid/:itemCode` - Get borrowing recommendations
- `POST /api/borrow/request` - Create borrowing request

**Reports:**
- `GET /api/reports/summary` - Get dashboard summary
- `GET /api/reports/discrepancies` - Get all discrepancies

## License

MIT
