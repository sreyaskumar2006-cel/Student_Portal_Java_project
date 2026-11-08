import nodemailer from 'nodemailer';

export interface EmailLogEntry {
  id: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  type: 'REGISTRATION_CONFIRMATION' | 'ACCOUNT_APPROVED' | 'ACCOUNT_REJECTED';
  sentAt: string;
  status: 'DELIVERED' | 'DISPATCHED_SANDBOX' | 'FAILED';
  previewHtml?: string;
  error?: string;
}

// In-memory delivery log for audit and admin preview
export const emailDeliveryLogs: EmailLogEntry[] = [];

// Base branding styling
const emailHeaderHtml = `
  <div style="background: linear-gradient(135deg, #070e1e 0%, #0d1b38 100%); padding: 28px 24px; border-bottom: 3px solid #06b6d4; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
    <div style="display: inline-block; width: 44px; height: 44px; line-height: 44px; border-radius: 12px; background: rgba(6, 182, 212, 0.15); border: 1px solid rgba(6, 182, 212, 0.4); color: #22d3ee; font-weight: 900; font-size: 20px; margin-bottom: 8px;">BMCE</div>
    <h1 style="color: #ffffff; font-size: 17px; font-weight: 800; margin: 0; letter-spacing: 0.5px;">BASELIOS MATHEWS II COLLEGE OF ENGINEERING</h1>
    <p style="color: #94a3b8; font-size: 11px; margin: 4px 0 0 0; letter-spacing: 0.3px;">Lake View, Sasthamcotta, Kollam, Kerala • Affiliated to KTU</p>
    <div style="margin-top: 10px; display: inline-block; background: rgba(6, 182, 212, 0.1); border: 1px solid rgba(6, 182, 212, 0.3); padding: 3px 10px; border-radius: 20px; font-size: 10px; color: #38bdf8; font-weight: 700; text-transform: uppercase;">Students Portal (NOVA)</div>
  </div>
`;

const emailFooterHtml = `
  <div style="background: #050914; padding: 20px 24px; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; border-top: 1px solid #1e293b; color: #64748b; font-size: 11px;">
    <p style="margin: 0 0 6px 0;">This is an automated institutional notification from the Office of Academic Affairs & Admissions.</p>
    <p style="margin: 0; color: #475569;">© 2025–2026 Baselios Mathews II College of Engineering • Dept of Computer Science & Engineering</p>
    <p style="margin: 6px 0 0 0; color: #0284c7;">Helpline: +91 7593933552 • admissions@bmce.ac.in</p>
  </div>
`;

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : 587;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
  }

  // Development sandbox fallback: logs to console & captures in emailDeliveryLogs
  return null;
}

export const emailService = {
  /**
   * 1. Send Registration Confirmation Email (Pending Approval)
   */
  async sendRegistrationConfirmation(student: {
    name: string;
    email: string;
    studentId: string;
    department: string;
    semester: number | string;
    phone?: string;
  }): Promise<{ success: boolean; logId: string; mode: string }> {
    const subject = `[BMCE Portal] Registration Received - Awaiting Administrator Approval (${student.studentId})`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0; padding:20px; background:#070b14; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <div style="max-width: 580px; margin: 0 auto; background: #0c1324; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 20px 40px rgba(0,0,0,0.6);">
          ${emailHeaderHtml}
          
          <div style="padding: 32px 28px; color: #e2e8f0;">
            <div style="display: inline-block; background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.4); padding: 4px 12px; border-radius: 12px; font-size: 11px; font-weight: 700; color: #fbbf24; text-transform: uppercase; margin-bottom: 16px;">
              Status: Registration Pending Approval
            </div>

            <h2 style="color: #ffffff; font-size: 20px; margin: 0 0 12px 0; font-weight: 800;">
              Welcome, ${student.name}!
            </h2>

            <p style="color: #94a3b8; font-size: 13px; line-height: 1.6; margin: 0 0 20px 0;">
              Your student registration request for the <strong>BMCE Student Portal (NOVA)</strong> has been successfully received by the Academic Affairs & Admissions Office.
            </p>

            <div style="background: #070e1e; border: 1px solid #1e293b; border-radius: 12px; padding: 18px; margin-bottom: 22px;">
              <h3 style="color: #38bdf8; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 12px 0; font-weight: 700;">
                Application Record
              </h3>
              <table style="width: 100%; font-size: 12px; color: #cbd5e1; border-collapse: collapse;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; width: 40%;">Student Roll ID:</td>
                  <td style="padding: 6px 0; font-family: monospace; font-weight: 700; color: #ffffff;">${student.studentId}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Full Name:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #ffffff;">${student.name}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Department:</td>
                  <td style="padding: 6px 0; color: #cbd5e1;">${student.department}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Academic Semester:</td>
                  <td style="padding: 6px 0; color: #cbd5e1;">Semester ${student.semester} (B.Tech)</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Institutional Email:</td>
                  <td style="padding: 6px 0; color: #38bdf8;">${student.email}</td>
                </tr>
              </table>
            </div>

            <div style="background: rgba(14, 165, 233, 0.08); border-left: 3px solid #0284c7; padding: 12px 16px; border-radius: 6px; font-size: 12px; color: #bae6fd; line-height: 1.5; margin-bottom: 22px;">
              <strong>Institutional Security Notice:</strong> In accordance with BMCE College regulations (Section 2.2.2), your account is queued for review by the Academic Administrator to verify your KTU roll details. Access to the student dashboard is restricted until your application is formally approved.
            </div>

            <p style="color: #94a3b8; font-size: 12px; line-height: 1.6; margin: 0;">
              You will receive an automated activation email immediately once the Administrator approves your application.
            </p>
          </div>

          ${emailFooterHtml}
        </div>
      </body>
      </html>
    `;

    return this.dispatchEmail({
      recipientEmail: student.email,
      recipientName: student.name,
      subject,
      html,
      type: 'REGISTRATION_CONFIRMATION',
    });
  },

  /**
   * 2. Send Account Approval Email (Account Activated)
   */
  async sendAccountApproved(student: {
    name: string;
    email: string;
    studentId: string;
    department?: string;
    semester?: number | string;
  }): Promise<{ success: boolean; logId: string; mode: string }> {
    const subject = `✓ [BMCE Portal] Account Approved - Welcome to BMCE Students Portal (${student.studentId})`;
    const portalUrl = process.env.APP_URL || 'https://ais-pre-qghl6iujrvoiyust7wcftt-975171044619.asia-southeast1.run.app';

    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0; padding:20px; background:#070b14; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <div style="max-width: 580px; margin: 0 auto; background: #0c1324; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 20px 40px rgba(0,0,0,0.6);">
          ${emailHeaderHtml}
          
          <div style="padding: 32px 28px; color: #e2e8f0;">
            <div style="display: inline-block; background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.4); padding: 4px 12px; border-radius: 12px; font-size: 11px; font-weight: 700; color: #34d399; text-transform: uppercase; margin-bottom: 16px;">
              ✓ Status: Account Activated & Approved
            </div>

            <h2 style="color: #ffffff; font-size: 20px; margin: 0 0 12px 0; font-weight: 800;">
              Congratulations, ${student.name}!
            </h2>

            <p style="color: #94a3b8; font-size: 13px; line-height: 1.6; margin: 0 0 20px 0;">
              Your student registration has been verified and <strong style="color: #34d399;">APPROVED</strong> by the Academic Administrator. Your account is now fully active.
            </p>

            <div style="background: #070e1e; border: 1px solid #1e293b; border-radius: 12px; padding: 18px; margin-bottom: 22px;">
              <h3 style="color: #38bdf8; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 12px 0; font-weight: 700;">
                Your Portal Credentials
              </h3>
              <table style="width: 100%; font-size: 12px; color: #cbd5e1; border-collapse: collapse;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; width: 40%;">Student Roll ID:</td>
                  <td style="padding: 6px 0; font-family: monospace; font-weight: 700; color: #ffffff;">${student.studentId}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Registered Email:</td>
                  <td style="padding: 6px 0; color: #38bdf8;">${student.email}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Access Level:</td>
                  <td style="padding: 6px 0; font-weight: 700; color: #34d399;">VERIFIED STUDENT</td>
                </tr>
              </table>
            </div>

            <div style="text-align: center; margin: 28px 0;">
              <a href="${portalUrl}" style="display: inline-block; background: linear-gradient(135deg, #06b6d4 0%, #2563eb 100%); color: #ffffff; text-decoration: none; font-weight: 800; font-size: 13px; padding: 12px 28px; border-radius: 10px; text-transform: uppercase; letter-spacing: 0.5px; box-shadow: 0 4px 14px rgba(6, 182, 212, 0.4);">
                Sign In to Student Dashboard
              </a>
            </div>

            <div style="background: rgba(15, 23, 42, 0.6); border: 1px solid #1e293b; padding: 14px; border-radius: 8px; font-size: 11px; color: #94a3b8; line-height: 1.5;">
              <strong>What's waiting for you:</strong>
              <ul style="margin: 6px 0 0 0; padding-left: 18px; color: #cbd5e1;">
                <li>Real-time attendance tracking & subject-wise percentage</li>
                <li>KTU course timetable & exam schedule notifications</li>
                <li>Downloadable class lecture notes, slides, and question banks</li>
                <li>Personal academic performance and SGPA summaries</li>
              </ul>
            </div>
          </div>

          ${emailFooterHtml}
        </div>
      </body>
      </html>
    `;

    return this.dispatchEmail({
      recipientEmail: student.email,
      recipientName: student.name,
      subject,
      html,
      type: 'ACCOUNT_APPROVED',
    });
  },

  /**
   * 3. Send Account Rejection Email
   */
  async sendAccountRejected(
    student: { name: string; email: string; studentId: string },
    reason?: string
  ): Promise<{ success: boolean; logId: string; mode: string }> {
    const subject = `[BMCE Portal] Update on your Registration Request (${student.studentId})`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0; padding:20px; background:#070b14; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <div style="max-width: 580px; margin: 0 auto; background: #0c1324; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 20px 40px rgba(0,0,0,0.6);">
          ${emailHeaderHtml}
          
          <div style="padding: 32px 28px; color: #e2e8f0;">
            <div style="display: inline-block; background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.4); padding: 4px 12px; border-radius: 12px; font-size: 11px; font-weight: 700; color: #f87171; text-transform: uppercase; margin-bottom: 16px;">
              Status: Registration Request Rejected
            </div>

            <h2 style="color: #ffffff; font-size: 20px; margin: 0 0 12px 0; font-weight: 800;">
              Hello, ${student.name}
            </h2>

            <p style="color: #94a3b8; font-size: 13px; line-height: 1.6; margin: 0 0 20px 0;">
              We are writing to inform you that your registration application for Student ID <strong>${student.studentId}</strong> could not be approved at this time.
            </p>

            <div style="background: rgba(239, 68, 68, 0.08); border-left: 3px solid #ef4444; padding: 14px 16px; border-radius: 6px; font-size: 12px; color: #fecaca; line-height: 1.5; margin-bottom: 22px;">
              <strong>Administrator Remarks:</strong><br/>
              ${reason || 'Institutional roll verification mismatch or invalid department credentials. Please contact the admissions desk.'}
            </div>

            <p style="color: #94a3b8; font-size: 12px; line-height: 1.6; margin: 0 0 16px 0;">
              If you believe this decision was made in error or wish to submit updated verification documents, please contact the College Academic Office:
            </p>

            <div style="background: #070e1e; border: 1px solid #1e293b; border-radius: 10px; padding: 14px; font-size: 11px; color: #cbd5e1;">
              <div><strong>Admissions Desk:</strong> Room 104, Administration Block, BMCE</div>
              <div style="margin-top: 4px;"><strong>Email:</strong> admissions@bmce.ac.in</div>
              <div style="margin-top: 4px;"><strong>Helpline:</strong> +91 476 2835579 / +91 7593933552</div>
            </div>
          </div>

          ${emailFooterHtml}
        </div>
      </body>
      </html>
    `;

    return this.dispatchEmail({
      recipientEmail: student.email,
      recipientName: student.name,
      subject,
      html,
      type: 'ACCOUNT_REJECTED',
    });
  },

  /**
   * Internal dispatcher handling both live SMTP and sandbox delivery log
   */
  async dispatchEmail(payload: {
    recipientEmail: string;
    recipientName: string;
    subject: string;
    html: string;
    type: 'REGISTRATION_CONFIRMATION' | 'ACCOUNT_APPROVED' | 'ACCOUNT_REJECTED';
  }): Promise<{ success: boolean; logId: string; mode: string }> {
    const logId = `eml_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const transporter = getTransporter();

    const fromAddress = process.env.SMTP_FROM || 'BMCE Student Portal <admissions@bmce.ac.in>';

    if (transporter) {
      try {
        await transporter.sendMail({
          from: fromAddress,
          to: `"${payload.recipientName}" <${payload.recipientEmail}>`,
          subject: payload.subject,
          html: payload.html,
        });

        const entry: EmailLogEntry = {
          id: logId,
          recipientEmail: payload.recipientEmail,
          recipientName: payload.recipientName,
          subject: payload.subject,
          type: payload.type,
          sentAt: new Date().toISOString(),
          status: 'DELIVERED',
          previewHtml: payload.html,
        };
        emailDeliveryLogs.unshift(entry);
        console.log(`[EmailService] SMTP email delivered to ${payload.recipientEmail}: "${payload.subject}"`);
        return { success: true, logId, mode: 'LIVE_SMTP' };
      } catch (err: any) {
        console.warn(`[EmailService] Live SMTP delivery failed, falling back to sandbox:`, err.message);
        const entry: EmailLogEntry = {
          id: logId,
          recipientEmail: payload.recipientEmail,
          recipientName: payload.recipientName,
          subject: payload.subject,
          type: payload.type,
          sentAt: new Date().toISOString(),
          status: 'DISPATCHED_SANDBOX',
          previewHtml: payload.html,
          error: err.message,
        };
        emailDeliveryLogs.unshift(entry);
        return { success: true, logId, mode: 'SANDBOX_FALLBACK' };
      }
    }

    // Sandbox mode: logs to standard output and records in emailDeliveryLogs
    const entry: EmailLogEntry = {
      id: logId,
      recipientEmail: payload.recipientEmail,
      recipientName: payload.recipientName,
      subject: payload.subject,
      type: payload.type,
      sentAt: new Date().toISOString(),
      status: 'DISPATCHED_SANDBOX',
      previewHtml: payload.html,
    };
    emailDeliveryLogs.unshift(entry);
    console.log(`[EmailService Sandbox] Dispatched ${payload.type} to ${payload.recipientEmail}: "${payload.subject}"`);
    return { success: true, logId, mode: 'SANDBOX' };
  },

  getEmailLogs(): EmailLogEntry[] {
    return emailDeliveryLogs;
  },
};
