# PRODUCT REQUIREMENTS DOCUMENT (PRD)

# FIRE EXTINGUISHER MANAGEMENT SYSTEM (FEMS)

## 1. PROJECT INFORMATION

### Project Title

Fire Extinguisher Management System (FEMS)

### Client

TZW LTD

### Project Type

Web-Based Microservices Application

### Prepared By

Full Stack Software Engineer

### Project Background

TZW LTD is a company specializing in the management, inspection, maintenance, and compliance monitoring of fire safety equipment across commercial, industrial, and institutional facilities. The organization currently operates a monolithic fire extinguisher management system that has become increasingly difficult to maintain and scale.

The current system experiences several operational challenges including missed inspection schedules, difficulties in tracking maintenance activities, delayed compliance reporting, and limited visibility into extinguisher status across facilities. These challenges negatively impact operational efficiency and regulatory compliance.

To address these issues, TZW LTD intends to migrate from a monolithic architecture to a microservices-based system that provides improved scalability, maintainability, security, and availability. The new system will centralize fire extinguisher registration, inspection scheduling, maintenance tracking, compliance monitoring, user management, and reporting capabilities.

The system will provide real-time visibility into fire extinguisher status while supporting multiple user roles with different responsibilities and permissions.

---

# 2. BUSINESS OBJECTIVES

The proposed system aims to achieve the following objectives:

• Improve management of fire extinguishers across all facilities.

• Eliminate missed inspection deadlines.

• Maintain complete maintenance records for every extinguisher.

• Improve regulatory compliance tracking.

• Provide real-time reporting and analytics.

• Enhance operational efficiency through automation.

• Improve system scalability and availability through microservices architecture.

• Strengthen system security through role-based access control and JWT authentication.

• Enable faster decision-making through centralized dashboards and reporting tools.

• Reduce manual paperwork and administrative overhead.

---

# 3. PROJECT SCOPE

The Fire Extinguisher Management System will provide functionality for:

### User Management

The system shall allow users to create accounts, authenticate securely, manage profiles, recover passwords, and access features according to their assigned roles.

### Fire Extinguisher Management

The system shall allow authorized users to register, update, track, and manage fire extinguisher information throughout its lifecycle.

### Inspection Management

The system shall support scheduling, conducting, monitoring, and reporting inspections.

### Maintenance Management

The system shall allow inspectors to record maintenance activities, recommendations, issues identified, and repair histories.

### Compliance Monitoring

The system shall continuously monitor extinguisher compliance status based on inspection schedules, maintenance records, and expiry dates.

### Reporting and Analytics

The system shall generate operational reports, compliance reports, maintenance reports, inventory reports, and downloadable documents.

### Notifications

The system shall notify relevant personnel regarding upcoming inspections, maintenance schedules, overdue inspections, and extinguisher expirations.

---

# 4. USER ROLES AND RESPONSIBILITIES

## System Administrator

The Administrator is responsible for overall system management.

Responsibilities include:

• Managing user accounts.

• Creating and assigning roles.

• Monitoring all fire extinguishers.

• Viewing all inspections and maintenance activities.

• Generating reports.

• Managing compliance records.

• Monitoring system activity logs.

• Managing system settings.

The Administrator has full access to all system features.

---

## Inspector

The Inspector is responsible for field operations.

Responsibilities include:

• Conducting inspections.

• Scheduling inspections.

• Recording inspection outcomes.

• Logging maintenance activities.

• Updating extinguisher status.

• Reporting safety concerns.

• Viewing assigned work schedules.

Inspectors have limited access based on operational responsibilities.

---

## Standard User

The User represents facility managers, safety officers, or authorized personnel.

Responsibilities include:

• Viewing extinguisher status.

• Requesting inspections.

• Viewing maintenance history.

• Receiving notifications.

• Monitoring compliance status.

Users cannot modify critical system information.

---

# 5. FUNCTIONAL REQUIREMENTS

## User Registration

The system shall provide a registration page allowing new users to create accounts.

The registration process shall collect:

• First Name

• Last Name

• Email Address

• Password

• Password Confirmation

The system shall validate all submitted information before account creation.

The system shall prevent duplicate email registrations.

The system shall enforce strong password requirements.

Upon successful registration, the user shall receive confirmation of account creation.

---

## User Authentication

The system shall provide secure login functionality.

Users shall authenticate using email and password.

The system shall generate secure JWT tokens after successful authentication.

Users shall remain authenticated during active sessions.

The system shall allow users to logout securely.

The system shall invalidate expired sessions automatically.

Unauthorized users shall be prevented from accessing protected resources.

---

## Password Recovery

The system shall allow users to recover forgotten passwords.

Users shall receive password reset instructions through email.

Password reset links shall expire after a specified period.

The system shall require password confirmation before updating credentials.

---

## Profile Management

Users shall be able to:

• Update personal information.

• Change passwords.

• Upload profile pictures.

• View account information.

• Manage notification preferences.

Changes shall be reflected immediately upon successful update.

---

# 6. FIRE EXTINGUISHER MANAGEMENT REQUIREMENTS

The system shall maintain a centralized inventory of all fire extinguishers.

Each extinguisher shall contain complete identification and operational information.

Users with appropriate permissions shall be able to:

• Register new extinguishers.

• View extinguisher information.

• Update extinguisher details.

• Delete extinguisher records.

• Search extinguisher inventory.

• Filter extinguisher records.

• Track extinguisher status.

The system shall maintain historical records for every extinguisher.

The system shall display visual indicators showing whether extinguishers are active, expired, due for inspection, under maintenance, or out of service.

---

# 7. INSPECTION MANAGEMENT REQUIREMENTS

The system shall allow authorized users to schedule inspections.

Inspection scheduling shall include:

• Selecting the fire extinguisher.

• Selecting an inspector.

• Choosing inspection date.

• Choosing inspection time.

• Adding inspection notes.

The system shall automatically notify assigned inspectors.

Inspectors shall be able to record inspection outcomes.

Inspection results shall include:

• Pass status.

• Fail status.

• Observations.

• Defects identified.

• Recommendations.

The system shall maintain complete inspection histories.

The system shall identify overdue inspections automatically.

---

# 8. MAINTENANCE MANAGEMENT REQUIREMENTS

The system shall allow inspectors to record maintenance activities.

Maintenance records shall include:

• Extinguisher identification.

• Maintenance date.

• Actions performed.

• Issues discovered.

• Corrective actions taken.

• Recommendations.

The system shall maintain permanent maintenance history.

Users shall be able to review maintenance records at any time.

The system shall generate maintenance frequency statistics.

---

# 9. COMPLIANCE MANAGEMENT REQUIREMENTS

The system shall continuously evaluate compliance status.

The system shall identify:

• Expired extinguishers.

• Upcoming expirations.

• Missed inspections.

• Overdue maintenance.

• Compliance violations.

Compliance dashboards shall display compliance percentages and risk indicators.

The system shall notify relevant personnel whenever compliance issues are detected.

---

# 10. REPORTING REQUIREMENTS

The system shall generate real-time reports.

Reports shall include:

### Inventory Reports

Total number of extinguishers.

Daily inventory summaries.

Monthly inventory summaries.

Yearly inventory summaries.

Location-based inventories.

Type-based inventories.

---

### Inspection Reports

Pending inspections.

Completed inspections.

Failed inspections.

Overdue inspections.

Inspector performance summaries.

---

### Compliance Reports

Compliance status.

Expired extinguishers.

Upcoming expirations.

Compliance trends.

Risk assessment reports.

---

### Maintenance Reports

Maintenance history.

Maintenance frequency.

Recent maintenance activities.

Recurring issues.

Cost and effort analysis.

---

Reports shall be exportable in:

• PDF format

• CSV format

Reports shall be printable and downloadable.

---

# 11. USER INTERFACE REQUIREMENTS

The system shall provide a modern and responsive user interface.

The interface shall adapt to:

• Desktop devices

• Tablets

• Mobile devices

The design shall emphasize usability and visual appeal.

The dashboard shall display key information through:

• Summary cards

• Graphs

• Charts

• Statistics

• Notifications

The system shall use intuitive navigation.

Users shall be able to access information with minimal clicks.

The interface shall maintain consistent colors, typography, and spacing throughout the application.

A professional safety-management theme shall be applied.

---

# 12. SECURITY REQUIREMENTS

The system shall implement industry-standard security controls.

Security measures shall include:

• JWT Authentication.

• Role-Based Authorization.

• Password Encryption.

• Rate Limiting.

• Input Validation.

• Protection against SQL Injection.

• Protection against Cross-Site Scripting (XSS).

• Protection against Cross-Site Request Forgery (CSRF).

• Brute Force Protection.

• Secure Session Management.

• Audit Logging.

• Secure API Communication.

The system shall log all critical activities for security auditing purposes.

---

# 13. PERFORMANCE REQUIREMENTS

The system shall support concurrent users without performance degradation.

The application shall maintain high availability.

The system shall provide fast page loading times.

Reports shall be generated efficiently even with large datasets.

The architecture shall support future expansion without significant redesign.

---

# 14. TESTING REQUIREMENTS

All APIs shall undergo comprehensive testing.

Testing shall include:

• Functional Testing

• Integration Testing

• Security Testing

• Performance Testing

• User Acceptance Testing

All endpoints shall be documented using Swagger.

---

# 15. SUCCESS CRITERIA

The project shall be considered successful if:

• Users can securely register and login.

• Fire extinguishers can be managed successfully.

• Inspections can be scheduled and tracked.

• Maintenance records can be maintained accurately.

• Compliance can be monitored effectively.

• Reports can be generated in real time.

• Security requirements are fully implemented.

• The application is responsive across all devices.

• The system demonstrates high availability and scalability.

• All APIs are fully documented and tested.

• The user interface is professional, attractive, and easy to use.

The final solution shall provide TZW LTD with a secure, scalable, maintainable, and user-friendly platform for managing fire extinguisher operations and compliance activities.
