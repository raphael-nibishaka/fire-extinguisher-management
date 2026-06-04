erDiagram

    USERS {
        UUID id PK
        STRING first_name
        STRING last_name
        STRING email
        STRING password_hash
        STRING role
        STRING phone_number
        STRING profile_picture
        BOOLEAN is_active
        TIMESTAMP last_login
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    FIRE_EXTINGUISHERS {
        UUID id PK
        STRING serial_number
        STRING location
        STRING building
        STRING floor
        STRING room
        STRING type
        STRING size
        DATE installation_date
        DATE expiry_date
        STRING manufacturer
        STRING status
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    INSPECTIONS {
        UUID id PK
        UUID extinguisher_id FK
        UUID inspector_id FK
        DATE inspection_date
        STRING inspection_status
        TEXT observations
        TEXT findings
        TEXT recommendations
        TIMESTAMP created_at
    }

    INSPECTION_SCHEDULES {
        UUID id PK
        UUID extinguisher_id FK
        UUID assigned_inspector FK
        DATE scheduled_date
        TIME scheduled_time
        STRING schedule_status
        TIMESTAMP created_at
    }

    MAINTENANCE_LOGS {
        UUID id PK
        UUID extinguisher_id FK
        UUID inspector_id FK
        STRING action_taken
        TEXT issues_identified
        TEXT recommendations
        DATE maintenance_date
        STRING maintenance_status
        TIMESTAMP created_at
    }

    COMPLIANCE_RECORDS {
        UUID id PK
        UUID extinguisher_id FK
        STRING compliance_status
        TEXT remarks
        DATE compliance_check_date
        TIMESTAMP created_at
    }

    NOTIFICATIONS {
        UUID id PK
        UUID user_id FK
        STRING title
        STRING message
        STRING notification_type
        BOOLEAN is_read
        TIMESTAMP created_at
    }

    REPORTS {
        UUID id PK
        UUID generated_by FK
        STRING report_type
        STRING report_format
        STRING report_name
        TIMESTAMP generated_at
    }

    AUDIT_LOGS {
        UUID id PK
        UUID user_id FK
        STRING action
        STRING entity_name
        UUID entity_id
        TEXT description
        STRING ip_address
        TIMESTAMP created_at
    }

    PASSWORD_RESETS {
        UUID id PK
        UUID user_id FK
        STRING token
        TIMESTAMP expiry_time
        BOOLEAN used
    }

    USER_SESSIONS {
        UUID id PK
        UUID user_id FK
        STRING access_token
        STRING refresh_token
        TIMESTAMP login_time
        TIMESTAMP expiry_time
    }

    USERS ||--o{ INSPECTIONS : performs

    USERS ||--o{ MAINTENANCE_LOGS : records

    USERS ||--o{ NOTIFICATIONS : receives

    USERS ||--o{ REPORTS : generates

    USERS ||--o{ AUDIT_LOGS : creates

    USERS ||--o{ PASSWORD_RESETS : requests

    USERS ||--o{ USER_SESSIONS : owns

    USERS ||--o{ INSPECTION_SCHEDULES : assigned

    FIRE_EXTINGUISHERS ||--o{ INSPECTIONS : inspected

    FIRE_EXTINGUISHERS ||--o{ INSPECTION_SCHEDULES : scheduled_for

    FIRE_EXTINGUISHERS ||--o{ MAINTENANCE_LOGS : maintained

    FIRE_EXTINGUISHERS ||--o{ COMPLIANCE_RECORDS : evaluated
