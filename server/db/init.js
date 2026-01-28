import { getPool, sql } from './sqlserver.js';

// Creates required tables if they don't exist.
// Safe to call on every start.

export async function ensureSchema() {
  const pool = await getPool();

  // Email verification codes (one row per issued code)
  await pool.request().query(`
    IF OBJECT_ID('dbo.email_verification_codes', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.email_verification_codes (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        email NVARCHAR(320) NOT NULL,
        user_id NVARCHAR(128) NULL,
        code_hash VARBINARY(32) NOT NULL,
        salt VARBINARY(16) NOT NULL,
        expires_at DATETIME2(0) NOT NULL,
        consumed_at DATETIME2(0) NULL,
        created_at DATETIME2(0) NOT NULL CONSTRAINT DF_email_verification_codes_created_at DEFAULT SYSUTCDATETIME()
      );

      CREATE INDEX IX_email_verification_codes_email_created_at
      ON dbo.email_verification_codes(email, created_at DESC);
    END
  `);

  // Resend verification emails we attempted/sent (linked to a code row)
  await pool.request().query(`
    IF OBJECT_ID('dbo.resend_verification_emails', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.resend_verification_emails (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        email NVARCHAR(320) NOT NULL,
        user_id NVARCHAR(128) NULL,
        verification_code_id BIGINT NOT NULL,
        resend_message_id NVARCHAR(128) NULL,
        subject NVARCHAR(200) NOT NULL,
        status NVARCHAR(50) NOT NULL CONSTRAINT DF_resend_verification_emails_status DEFAULT 'created',
        created_at DATETIME2(0) NOT NULL CONSTRAINT DF_resend_verification_emails_created_at DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_resend_verification_emails_code
          FOREIGN KEY (verification_code_id) REFERENCES dbo.email_verification_codes(id)
      );

      CREATE INDEX IX_resend_verification_emails_email_created_at
      ON dbo.resend_verification_emails(email, created_at DESC);
    END
  `);

  // Every attempt (send / verify / resend webhook)
  await pool.request().query(`
    IF OBJECT_ID('dbo.resend_verification_attempts', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.resend_verification_attempts (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        action NVARCHAR(30) NOT NULL, -- send | verify | webhook
        email NVARCHAR(320) NULL,
        user_id NVARCHAR(128) NULL,
        verification_code_id BIGINT NULL,
        resend_email_id BIGINT NULL,
        success BIT NOT NULL,
        ip NVARCHAR(45) NULL,
        user_agent NVARCHAR(300) NULL,
        error_message NVARCHAR(4000) NULL,
        payload NVARCHAR(MAX) NULL,
        created_at DATETIME2(0) NOT NULL CONSTRAINT DF_resend_verification_attempts_created_at DEFAULT SYSUTCDATETIME()
      );

      CREATE INDEX IX_resend_verification_attempts_email_created_at
      ON dbo.resend_verification_attempts(email, created_at DESC);
    END
  `);

  // --- ISA / NIT email verification tables (SQL Server 2022) ---
  // Main table: dbo.nit_email_verifications
  await pool.request().query(`
    IF OBJECT_ID('dbo.nit_email_verifications', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.nit_email_verifications(
        id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_nit_email_verifications PRIMARY KEY DEFAULT NEWID(),
        nit VARCHAR(20) NOT NULL,
        email VARCHAR(255) NOT NULL,
        pin CHAR(6) NOT NULL,
        resend_message_id VARCHAR(255) NULL,
        status VARCHAR(20) NOT NULL CONSTRAINT DF_nev_status DEFAULT 'pending',
        created_at DATETIME2(3) NOT NULL CONSTRAINT DF_nev_created_at DEFAULT SYSDATETIME(),
        expires_at DATETIME2(3) NOT NULL,
        verified_at DATETIME2(3) NULL
      );
    END

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_nev_nit' AND object_id = OBJECT_ID('dbo.nit_email_verifications'))
      CREATE INDEX IX_nev_nit ON dbo.nit_email_verifications(nit);
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_nev_email' AND object_id = OBJECT_ID('dbo.nit_email_verifications'))
      CREATE INDEX IX_nev_email ON dbo.nit_email_verifications(email);
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_nev_status_expires' AND object_id = OBJECT_ID('dbo.nit_email_verifications'))
      CREATE INDEX IX_nev_status_expires ON dbo.nit_email_verifications(status, expires_at);
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_nev_resend_message_id' AND object_id = OBJECT_ID('dbo.nit_email_verifications'))
      CREATE INDEX IX_nev_resend_message_id ON dbo.nit_email_verifications(resend_message_id);
  `);

  // Attempts log for NIT verification (every send/verify/webhook attempt)
  await pool.request().query(`
    IF OBJECT_ID('dbo.nit_email_verification_attempts', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.nit_email_verification_attempts(
        id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_nev_attempts PRIMARY KEY DEFAULT NEWID(),
        verification_id UNIQUEIDENTIFIER NULL,
        action VARCHAR(30) NOT NULL, -- send | verify | webhook
        nit VARCHAR(20) NULL,
        email VARCHAR(255) NULL,
        success BIT NOT NULL,
        error_message NVARCHAR(1000) NULL,
        resend_message_id VARCHAR(255) NULL,
        ip VARCHAR(80) NULL,
        user_agent VARCHAR(300) NULL,
        payload NVARCHAR(MAX) NULL,
        created_at DATETIME2(3) NOT NULL CONSTRAINT DF_nev_attempts_created_at DEFAULT SYSDATETIME()
      );

      CREATE INDEX IX_nev_attempts_verification_id ON dbo.nit_email_verification_attempts(verification_id);
      CREATE INDEX IX_nev_attempts_email ON dbo.nit_email_verification_attempts(email);
      CREATE INDEX IX_nev_attempts_nit ON dbo.nit_email_verification_attempts(nit);
      CREATE INDEX IX_nev_attempts_resend_message_id ON dbo.nit_email_verification_attempts(resend_message_id);
    END
  `);
}
