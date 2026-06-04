import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import nodemailer from 'nodemailer'

const __dir = dirname(fileURLToPath(import.meta.url))
const logoCandidates = [
  join(__dir, '../../assets/branding/ignisafe-pro-logo.png'),
  join(__dir, '../../../../branding/ignisafe-pro-logo.png'),
]

function resolveLogo() {
  return logoCandidates.find((p) => existsSync(p)) ?? null
}

function createTransporter() {
  const useMailpit = process.env.SMTP_USE_MAILPIT === 'true'
  const host = useMailpit ? 'localhost' : (process.env.SMTP_HOST || 'localhost')
  const port = useMailpit ? 1025 : Number(process.env.SMTP_PORT) || 587
  const secure = process.env.SMTP_SECURE === 'true'
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: user && pass ? { user, pass } : undefined,
  })
}

const transporter = createTransporter()

const layoutTemplate = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/></head>
<body style="margin:0;font-family:Segoe UI,system-ui,sans-serif;background:#f4f6f8;color:#1a2332">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<div style="background:#fff;border-radius:8px;border:1px solid #e2e8f0;overflow:hidden">
<div style="text-align:center;padding:28px 24px 16px;border-bottom:1px solid #e2e8f0">
<img src="cid:ignisafe-logo" alt="IgnisSafe Pro" width="220" style="max-width:220px;height:auto"/>
</div>
<div style="padding:24px;font-size:15px;line-height:1.6">{{CONTENT}}</div>
<div style="padding:16px 24px 24px;font-size:12px;color:#64748b;text-align:center;border-top:1px solid #e2e8f0">
&copy; {{YEAR}} IgnisSafe Pro. Fire extinguisher safety management.
</div></div></div></body></html>`

export async function sendBrandedEmail(to: string, subject: string, contentHtml: string) {
  const html = layoutTemplate
    .replace('{{CONTENT}}', contentHtml)
    .replace('{{YEAR}}', String(new Date().getFullYear()))

  const logoPath = resolveLogo()
  const attachments = logoPath
    ? [{ filename: 'ignisafe-pro-logo.png', path: logoPath, cid: 'ignisafe-logo' }]
    : []

  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'noreply@ignisafe.local',
    to,
    subject,
    html,
    attachments,
  })
}
