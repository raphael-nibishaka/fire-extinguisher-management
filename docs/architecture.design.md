flowchart TB

%% ==========================
%% CLIENT LAYER
%% ==========================

subgraph CLIENT_LAYER["Client Layer"]
WEB[React Web Application]
ADMIN[Admin Dashboard]
end

%% ==========================
%% SECURITY LAYER
%% ==========================

subgraph SECURITY["Security Layer"]
LB[Load Balancer]
WAF[Web Application Firewall]
API[API Gateway]
end

%% ==========================
%% CORE SERVICES
%% ==========================

subgraph MICROSERVICES["Core Microservices"]

AUTH[Authentication Service]
USER[User Management Service]
EXT[Fire Extinguisher Service]
INSP[Inspection Service]
MAIN[Maintenance Service]
COMP[Compliance Service]
REPORT[Reporting Service]
NOTIFY[Notification Service]
AUDIT[Audit Logging Service]

end

%% ==========================
%% DATA LAYER
%% ==========================

subgraph DATABASES["Data Layer"]

AUTHDB[(Auth Database)]
USERDB[(User Database)]
EXTDB[(Extinguisher Database)]
INSPDB[(Inspection Database)]
MAINDB[(Maintenance Database)]
REPORTDB[(Reporting Database)]
AUDITDB[(Audit Database)]

end

%% ==========================
%% EXTERNAL SERVICES
%% ==========================

subgraph EXTERNAL["External Services"]

EMAIL[Email Service]
SMS[SMS Gateway]
PDF[PDF Generator]
CSV[CSV Export Service]

end

%% ==========================
%% MONITORING
%% ==========================

subgraph MONITORING["Monitoring & Observability"]

LOGS[Centralized Logs]
METRICS[Metrics Collector]
ALERTS[Alert Manager]

end

%% ==========================
%% FLOWS
%% ==========================

WEB --> LB
ADMIN --> LB

LB --> WAF
WAF --> API

API --> AUTH
API --> USER
API --> EXT
API --> INSP
API --> MAIN
API --> COMP
API --> REPORT
API --> NOTIFY
API --> AUDIT

%% DATABASE CONNECTIONS

AUTH --> AUTHDB
USER --> USERDB
EXT --> EXTDB
INSP --> INSPDB
MAIN --> MAINDB
REPORT --> REPORTDB
AUDIT --> AUDITDB

%% SERVICE COMMUNICATIONS

INSP --> EXT
MAIN --> EXT

COMP --> EXT
COMP --> INSP
COMP --> MAIN

REPORT --> EXT
REPORT --> INSP
REPORT --> MAIN
REPORT --> COMP

NOTIFY --> EMAIL
NOTIFY --> SMS

REPORT --> PDF
REPORT --> CSV

%% AUDIT

AUTH --> AUDIT
USER --> AUDIT
EXT --> AUDIT
INSP --> AUDIT
MAIN --> AUDIT
COMP --> AUDIT

%% MONITORING

AUTH --> LOGS
USER --> LOGS
EXT --> LOGS
INSP --> LOGS
MAIN --> LOGS
COMP --> LOGS
REPORT --> LOGS
NOTIFY --> LOGS

LOGS --> METRICS
METRICS --> ALERTS
