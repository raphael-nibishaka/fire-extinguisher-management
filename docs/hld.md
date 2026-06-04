High-Level Design (HLD)
Fire Extinguisher Management System (FEMS)
TZW LTD
1. Introduction

The Fire Extinguisher Management System (FEMS) is a cloud-based microservices application designed to automate and manage the complete lifecycle of fire extinguishers within commercial and industrial facilities managed by TZW LTD.

The system will replace the existing monolithic solution with a highly scalable, secure, maintainable, and fault-tolerant microservices architecture. The new platform will provide centralized management of fire extinguishers, inspections, maintenance activities, compliance monitoring, notifications, and reporting while ensuring high availability and real-time visibility across all facilities.

2. System Vision

The primary vision of the system is to provide a centralized digital platform that enables TZW LTD to:

Manage thousands of fire extinguishers efficiently.
Monitor inspection schedules in real time.
Track maintenance history.
Ensure regulatory compliance.
Generate operational reports instantly.
Improve accountability among inspectors.
Reduce paperwork and manual processes.
Increase overall fire safety readiness.
3. Architectural Style

The system will adopt a Microservices Architecture.

Each business capability will operate as an independent service with its own responsibility.

Benefits include:

Scalability

Services can scale independently based on demand.

Maintainability

Each service can be updated without affecting the entire system.

Reliability

Failure of one service does not stop the entire application.

Security

Security policies can be implemented independently across services.

Continuous Deployment

Services can be deployed independently.

4. High-Level Architecture
┌─────────────────────────────────────────────┐
│                React Frontend               │
└─────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────┐
│                  API Gateway                │
└─────────────────────────────────────────────┘
                        │
 ┌─────────┬─────────┬─────────┬─────────┬─────────┬─────────┐
 ▼         ▼         ▼         ▼         ▼         ▼
Auth     User   Extinguisher Inspection Maintenance Reporting
Service Service Service      Service     Service     Service
                          │
                          ▼
                 Notification Service
                          │
                          ▼
                   PostgreSQL Database
5. System Components

The system consists of three major layers:

Presentation Layer

Provides user interaction through a responsive web application.

Technology:

React.js
Tailwind CSS
Axios
React Router

Responsibilities:

User registration
Login
Dashboard visualization
Reports
Forms
Notifications
Application Layer

Contains all microservices.

Responsible for:

Business logic
Authentication
Authorization
Data processing
Data Layer

Responsible for:

Data persistence
Data retrieval
Reporting

Technology:

PostgreSQL
6. Microservices Design
6.1 Authentication Service
Purpose

Manages authentication and authorization.

Responsibilities
User registration
Login
Logout
Password reset
JWT token generation
Token validation
Features
Secure login
Session management
Password encryption
Role verification
Interactions

Communicates with:

User Service
API Gateway
6.2 User Management Service
Purpose

Manages all user-related operations.

Responsibilities
Create users
Update users
Delete users
Assign roles
Manage profiles
Roles Managed
Administrator

Full system access.

Inspector

Inspection and maintenance access.

User

Limited viewing access.

Features
Profile updates
Password changes
User search
User status management
6.3 Fire Extinguisher Management Service
Purpose

Manages the lifecycle of all fire extinguishers.

Responsibilities
Register extinguisher
Update extinguisher
Remove extinguisher
Search extinguishers
Track status
Information Managed
Serial Number
Type
Size
Location
Installation Date
Expiry Date
Status
Status Types
Active
Expired
Due for Inspection
Under Maintenance
Out of Service
Features
Search
Filtering
Pagination
QR Code Generation
6.4 Inspection Service
Purpose

Handles inspection operations.

Responsibilities
Schedule inspections
Assign inspectors
Record inspection outcomes
Monitor inspections
Features
Calendar scheduling
Inspection history
Inspection reminders
Inspection analytics
Inspection Status
Pending
Scheduled
Completed
Overdue
Failed
6.5 Maintenance Service
Purpose

Tracks all maintenance activities.

Responsibilities
Record maintenance logs
Update maintenance status
Store recommendations
Information Managed
Action Taken
Issues Identified
Recommendations
Maintenance Date
Features
Historical records
Maintenance frequency tracking
Maintenance analytics
6.6 Compliance Service
Purpose

Monitors compliance status.

Responsibilities
Expiry monitoring
Compliance scoring
Violation detection
Features
Compliance dashboard
Risk assessment
Compliance alerts
Compliance Indicators
Compliant
Warning
Critical
6.7 Reporting Service
Purpose

Generates reports and analytics.

Responsibilities
Inventory reporting
Inspection reporting
Compliance reporting
Maintenance reporting
Outputs
PDF
CSV
Features
Real-time dashboards
Historical trends
Export functionality
6.8 Notification Service
Purpose

Provides alerts and reminders.

Responsibilities
Email notifications
System alerts
Reminder scheduling
Notifications
Upcoming inspections
Expired extinguishers
Maintenance reminders
Password resets
6.9 Audit Logging Service
Purpose

Tracks system activities.

Responsibilities
User login tracking
User actions
System events
Events Logged
Login attempts
Record creation
Record updates
Record deletion
Benefits
Security monitoring
Accountability
Compliance auditing
7. API Gateway
Purpose

Acts as the single entry point for all requests.

Responsibilities
Route requests
Authenticate requests
Authorize requests
Load balancing
Request validation
Benefits
Improved security
Simplified architecture
Better monitoring
8. Frontend Design
Authentication Module

Pages:

Login
Register
Forgot Password
Reset Password
Dashboard Module

Displays:

Total Extinguishers
Active Extinguishers
Pending Inspections
Completed Inspections
Compliance Rate
Expired Extinguishers

Charts:

Inspection Trends
Maintenance Trends
Compliance Trends
Extinguisher Module

Pages:

Extinguisher List
Add Extinguisher
Edit Extinguisher
View Details

Features:

Search
Filters
Pagination
Inspection Module

Pages:

Schedule Inspection
Inspection Calendar
Inspection History
Maintenance Module

Pages:

Add Maintenance Record
Maintenance History
Maintenance Dashboard
Reporting Module

Pages:

Inventory Reports
Inspection Reports
Compliance Reports
Maintenance Reports
User Management Module

Pages:

User List
User Profile
Role Management
9. Security Architecture
Authentication

JWT Authentication

Authorization

Role-Based Access Control

Admin

Full Access

Inspector

Operational Access

User

Read Access

Security Controls
SQL Injection Protection

Input validation and parameterized queries.

Cross-Site Scripting Protection

Output encoding and sanitization.

CSRF Protection

Secure tokens.

Brute Force Protection

Rate limiting.

Password Security

BCrypt hashing.

Secure Communication

HTTPS encryption.

10. Availability and Scalability

The architecture supports horizontal scaling.

Scale Independently
Authentication Service
Inspection Service
Reporting Service
Notification Service
Load Balancing

Incoming traffic distributed across service instances.

Failover Mechanism

System remains operational if a service instance fails.

11. Monitoring and Logging

Monitoring tools collect:

Response times
CPU utilization
Memory utilization
Error rates
Service availability

Logs collected include:

Authentication logs
Inspection logs
Maintenance logs
System logs
