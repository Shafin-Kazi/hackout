# Green Hydrogen Subsidy Platform

A comprehensive blockchain-based platform for managing green hydrogen project subsidies with milestone-based disbursement, document management, and government oversight.

## 🚀 Features

- **Project Management**: Create and track green hydrogen projects with detailed milestones
- **Blockchain Integration**: Ethereum smart contracts for transparent subsidy disbursement
- **Document Management**: Cloudinary-powered file upload and storage
- **Payment Processing**: Stripe integration for application fees
- **Email Notifications**: SendGrid-powered email system with custom templates
- **Government Dashboard**: Tools for project review and subsidy approval
- **Audit Logging**: Comprehensive activity tracking and compliance
- **Dark/Light Theme**: User-friendly interface with theme switching

## 🛠️ Tech Stack

- **Frontend**: Next.js 15.5.2, React, Tailwind CSS v4
- **Backend**: Next.js API Routes, Node.js
- **Database**: MongoDB Atlas
- **Blockchain**: Ethereum, Ethers.js, Solidity Smart Contracts
- **File Storage**: Cloudinary
- **Payments**: Stripe
- **Email**: SendGrid
- **Authentication**: NextAuth.js

## 📋 Prerequisites

- Node.js 18+ and npm
- MongoDB Atlas account
- Cloudinary account
- Stripe account
- SendGrid account
- Infura/Ethereum RPC endpoint
- MetaMask or similar Web3 wallet

## 🔧 Installation & Setup

### 1. Clone and Install Dependencies

```bash
git clone <your-repo-url>
cd hackathon
npm install
```

### 2. Environment Configuration

Copy the environment template:
```bash
cp .env.example .env.local
```

Fill in your API keys in `.env.local`:

#### MongoDB Atlas
```
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/<database>?retryWrites=true&w=majority
MONGODB_DB=green-hydrogen-platform
```

#### Cloudinary
```
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

#### Stripe
```
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

#### SendGrid
```
SENDGRID_API_KEY=SG....
SENDGRID_FROM_EMAIL=noreply@yourdomain.com
```

#### Ethereum/Infura
```
ETHEREUM_RPC_URL=https://mainnet.infura.io/v3/your-project-id
ETHEREUM_PRIVATE_KEY=your-private-key
SMART_CONTRACT_ADDRESS=deployed-contract-address
```

#### NextAuth
```
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-random-secret
```

### 3. Database Setup

The application will automatically connect to MongoDB Atlas. Ensure your MongoDB Atlas cluster:
- Allows connections from your IP address
- Has a database user with read/write permissions
- Uses the connection string format shown above

### 4. Smart Contract Deployment

Deploy the smart contract using Hardhat or Remix:

```bash
# Install Hardhat (if using local deployment)
npm install --save-dev hardhat @openzeppelin/contracts

# Deploy contract (example with Hardhat)
npx hardhat compile
npx hardhat run scripts/deploy.js --network mainnet
```

Update `SMART_CONTRACT_ADDRESS` in `.env.local` with your deployed contract address.

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📚 API Documentation

### Authentication
All API routes require authentication except public endpoints. Use NextAuth.js session tokens.

### Core Endpoints

#### Projects
- `GET /api/projects` - List projects with pagination
- `POST /api/projects` - Create new project
- `PUT /api/projects` - Update project

#### Subsidy Requests
- `GET /api/subsidy-requests` - List subsidy requests
- `POST /api/subsidy-requests` - Submit milestone for review
- `PUT /api/subsidy-requests` - Approve/reject subsidy request

#### File Upload
- `POST /api/upload` - Upload documents to Cloudinary
- `GET /api/upload` - List uploaded documents
- `DELETE /api/upload` - Delete document

#### Audit Logs
- `GET /api/audit-logs` - View audit logs (admin/government only)
- `POST /api/audit-logs` - Create audit log entry
- `DELETE /api/audit-logs` - Clean up old logs

## 🏗️ Project Structure

```
src/
├── app/                    # Next.js app router
│   ├── api/               # API routes
│   ├── auth/              # Authentication pages
│   └── dashboard/         # Dashboard pages
├── components/            # React components
├── lib/                   # Utility libraries
│   ├── auth.ts           # NextAuth configuration
│   ├── blockchain.ts     # Ethereum integration
│   ├── database.ts       # MongoDB connection
│   ├── fileUpload.ts     # Cloudinary service
│   ├── notifications.ts  # Email service
│   └── payments.ts       # Stripe integration
└── types/                # TypeScript type definitions
```

## 🔒 Security Features

- **Authentication**: NextAuth.js with secure session management
- **Authorization**: Role-based access control (user, government, admin)
- **Input Validation**: Comprehensive request validation
- **File Upload Security**: Type and size restrictions
- **Audit Logging**: Complete activity tracking
- **Smart Contract Security**: ReentrancyGuard, Pausable, Ownable

## 🎯 User Roles

### Regular Users
- Create and manage projects
- Submit milestone completion requests
- Upload project documents
- View project status and history

### Government Officials
- Review and approve projects
- Verify milestone completion
- Approve subsidy disbursements
- Access audit logs

### System Administrators
- Manage all projects and users
- Access complete audit trails
- Manage system configuration
- Emergency controls

## 🚦 Development Workflow

1. **Feature Development**: Create feature branches from main
2. **Testing**: Ensure all tests pass before committing
3. **Code Review**: Submit pull requests for review
4. **Deployment**: Deploy to staging before production

## � Monitoring & Analytics

The platform includes comprehensive logging and analytics:
- User activity tracking
- Project progress monitoring
- Financial transaction records
- System performance metrics

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## � Support

For support and questions:
- Check the documentation
- Review existing issues
- Create a new issue with detailed information

## 🔄 Updates & Maintenance

Regular updates include:
- Security patches
- Feature enhancements
- Performance optimizations
- Dependency updates
