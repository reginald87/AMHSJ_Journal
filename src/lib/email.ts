import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_SERVER_HOST,
  port: Number(process.env.EMAIL_SERVER_PORT),
  secure: false,
  auth: {
    user: process.env.EMAIL_SERVER_USER,
    pass: process.env.EMAIL_SERVER_PASSWORD,
  },
});

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<void> {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'noreply@amhsj.org',
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]*>/g, ''),
  });
}

export function getVerificationEmailTemplate(token: string, firstName: string): { subject: string; html: string } {
  const verifyUrl = `${process.env.NEXTAUTH_URL}/verify-email/${token}`;
  
  return {
    subject: 'Verify your AMHSJ account',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: 700;">Advances in Medicine and Health Sciences Journal</h1>
    <p style="color: #94a3b8; margin: 8px 0 0; font-size: 14px;">AMHSJ</p>
  </div>
  <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <h2 style="color: #0f172a; margin: 0 0 16px; font-size: 24px;">Welcome to AMHSJ, ${escapeHtml(firstName)}!</h2>
    <p style="color: #475569; margin: 0 0 24px; font-size: 16px;">Thank you for registering. Please verify your email address to activate your account and access the author dashboard.</p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${verifyUrl}" style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); color: #fbbf24; padding: 16px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; display: inline-block; border: 2px solid #fbbf24;">Verify Email Address</a>
    </div>
    <p style="color: #94a3b8; font-size: 14px; margin: 24px 0 0;">This link expires in 24 hours. If you didn't create an account, please ignore this email.</p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center;">Advances in Medicine and Health Sciences Journal<br>Your University Press</p>
  </div>
</body>
</html>
    `,
  };
}

export function getPasswordResetEmailTemplate(token: string, firstName: string): { subject: string; html: string } {
  const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password/${token}`;
  
  return {
    subject: 'Reset your AMHSJ password',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: 700;">Advances in Medicine and Health Sciences Journal</h1>
    <p style="color: #94a3b8; margin: 8px 0 0; font-size: 14px;">AMHSJ</p>
  </div>
  <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <h2 style="color: #0f172a; margin: 0 0 16px; font-size: 24px;">Password Reset Request</h2>
    <p style="color: #475569; margin: 0 0 24px; font-size: 16px;">Hi ${firstName},</p>
    <p style="color: #475569; margin: 0 0 24px; font-size: 16px;">You requested to reset your password. Click the button below to create a new password.</p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${resetUrl}" style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); color: #fbbf24; padding: 16px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; display: inline-block; border: 2px solid #fbbf24;">Reset Password</a>
    </div>
    <p style="color: #94a3b8; font-size: 14px; margin: 24px 0 0;">This link expires in 1 hour. If you didn't request this, please ignore this email.</p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center;">Advances in Medicine and Health Sciences Journal</p>
  </div>
</body>
</html>
    `,
  };
}

export function getManuscriptSubmissionEmailTemplate(manuscriptId: string, title: string, firstName: string): { subject: string; html: string } {
  return {
    subject: `Manuscript Submitted: ${title}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: 700;">Advances in Medicine and Health Sciences Journal</h1>
  </div>
  <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <h2 style="color: #0f172a; margin: 0 0 16px; font-size: 24px;">Manuscript Successfully Submitted</h2>
    <p style="color: #475569; margin: 0 0 24px; font-size: 16px;">Dear ${escapeHtml(firstName)},</p>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">Your manuscript has been successfully submitted to <strong>Advances in Medicine and Health Sciences Journal</strong>.</p>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <p style="margin: 0 0 8px; color: #0f172a; font-weight: 600;">Manuscript ID: ${escapeHtml(manuscriptId)}</p>
      <p style="margin: 0; color: #475569;">Title: ${escapeHtml(title)}</p>
      <p style="margin: 8px 0 0; color: #475569;">Status: <span style="background: #dbeafe; color: #1e40af; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 600;">Submitted</span></p>
    </div>
    <p style="color: #475569; margin: 24px 0 0; font-size: 16px;">You will be notified by email as your manuscript is assigned to an editor, receives a decision, and is published. You can also track the progress of your manuscript in your <a href="${process.env.NEXTAUTH_URL}/dashboard/manuscripts" style="color: #0f172a; font-weight: 600;">author dashboard</a>.</p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center;">Advances in Medicine and Health Sciences Journal</p>
  </div>
</body>
</html>
    `,
  };
}

export function getReviewInvitationEmailTemplate(manuscriptId: string, title: string, firstName: string, dueDate: Date): { subject: string; html: string } {
  const acceptUrl = `${process.env.NEXTAUTH_URL}/review/invite/${manuscriptId}/accept`;
  const declineUrl = `${process.env.NEXTAUTH_URL}/review/invite/${manuscriptId}/decline`;
  
  return {
    subject: `Review Invitation: ${title}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: 700;">Advances in Medicine and Health Sciences Journal</h1>
  </div>
  <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <h2 style="color: #0f172a; margin: 0 0 16px; font-size: 24px;">Peer Review Invitation</h2>
    <p style="color: #475569; margin: 0 0 24px; font-size: 16px;">Dear Dr. ${firstName},</p>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">You have been invited to review the following manuscript for <strong>Advances in Medicine and Health Sciences Journal</strong>.</p>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <p style="margin: 0 0 8px; color: #0f172a; font-weight: 600;">Manuscript ID: ${manuscriptId}</p>
      <p style="margin: 0 0 8px; color: #475569;">Title: ${title}</p>
      <p style="margin: 0; color: #475569;">Due Date: ${dueDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
    </div>
    <div style="display: flex; gap: 16px; justify-content: center; margin: 32px 0; flex-wrap: wrap;">
      <a href="${acceptUrl}" style="background: #059669; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">Accept Review</a>
      <a href="${declineUrl}" style="background: #dc2626; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">Decline</a>
    </div>
    <p style="color: #94a3b8; font-size: 14px; margin: 24px 0 0; text-align: center;">Please respond within 7 days.</p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center;">Advances in Medicine and Health Sciences Journal</p>
  </div>
</body>
</html>
    `,
  };
}

export function getDecisionEmailTemplate(decision: string, manuscriptId: string, title: string, firstName: string, notesToAuthor?: string): { subject: string; html: string } {
  const decisionColors: Record<string, { bg: string; text: string; border: string }> = {
    ACCEPT: { bg: '#dcfce7', text: '#166534', border: '#86efac' },
    MINOR_REVISION: { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' },
    MAJOR_REVISION: { bg: '#fed7aa', text: '#9a3412', border: '#fb923c' },
    REJECT: { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' },
  };
  
  const colors = decisionColors[decision] || decisionColors.ACCEPT;
  const decisionLabel = decision.replace('_', ' ');
  
  return {
    subject: `Decision on Manuscript ${manuscriptId}: ${decisionLabel}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: 700;">Advances in Medicine and Health Sciences Journal</h1>
  </div>
  <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <h2 style="color: #0f172a; margin: 0 0 16px; font-size: 24px;">Editorial Decision</h2>
    <p style="color: #475569; margin: 0 0 24px; font-size: 16px;">Dear ${escapeHtml(firstName)},</p>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">A decision has been made on your manuscript submitted to <strong>Advances in Medicine and Health Sciences Journal</strong>.</p>
    <div style="background: ${colors.bg}; border: 1px solid ${colors.border}; border-radius: 8px; padding: 20px; margin: 24px 0; text-align: center;">
      <p style="margin: 0 0 8px; color: ${colors.text}; font-weight: 600; font-size: 14px;">MANUSCRIPT ID: ${escapeHtml(manuscriptId)}</p>
      <p style="margin: 0 0 12px; color: ${colors.text};">Title: ${escapeHtml(title)}</p>
      <span style="background: ${colors.border}; color: ${colors.text}; padding: 8px 20px; border-radius: 9999px; font-weight: 700; font-size: 16px;">${escapeHtml(decisionLabel)}</span>
    </div>
    ${notesToAuthor ? `
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <h3 style="color: #0f172a; margin: 0 0 12px; font-size: 16px;">Editor Comments:</h3>
      <p style="color: #475569; margin: 0; white-space: pre-wrap;">${escapeHtml(notesToAuthor)}</p>
    </div>
    ` : ''}
    <p style="color: #475569; margin: 24px 0 0; font-size: 16px;">Log in to your <a href="${process.env.NEXTAUTH_URL}/dashboard/manuscripts" style="color: #0f172a; font-weight: 600;">author dashboard</a> for next steps.</p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center;">Advances in Medicine and Health Sciences Journal</p>
  </div>
</body>
</html>
    `,
  };
}

export function getManuscriptStatusEmailTemplate(
  status: string,
  manuscriptId: string,
  title: string,
  firstName: string,
  options: { notes?: string; doi?: string; volumeLabel?: string; articleUrl?: string } = {}
): { subject: string; html: string } {
  const statusMeta: Record<
    string,
    { label: string; heading: string; intro: string; bg: string; text: string; border: string }
  > = {
    SUBMITTED: {
      label: 'Submitted',
      heading: 'Manuscript Successfully Submitted',
      intro: 'Your manuscript has been successfully submitted and is awaiting editorial assignment.',
      bg: '#dbeafe',
      text: '#1e40af',
      border: '#93c5fd',
    },
    UNDER_REVIEW: {
      label: 'Under Review',
      heading: 'Manuscript Under Review',
      intro: 'Your manuscript is now under review. The editorial team will contact you when a decision is available.',
      bg: '#e0e7ff',
      text: '#3730a3',
      border: '#a5b4fc',
    },
    UNDER_REVISION: {
      label: 'Revision Required',
      heading: 'Revision Requested',
      intro: 'Your manuscript requires revision before it can proceed. Please review the editor comments and submit your revised manuscript.',
      bg: '#fef3c7',
      text: '#92400e',
      border: '#fcd34d',
    },
    ACCEPTED: {
      label: 'Accepted',
      heading: 'Manuscript Accepted',
      intro: 'Your manuscript has been accepted for publication. The production team will contact you regarding the next steps.',
      bg: '#dcfce7',
      text: '#166534',
      border: '#86efac',
    },
    REJECTED: {
      label: 'Rejected',
      heading: 'Manuscript Decision',
      intro: 'A decision has been made on your manuscript. Please review the editor comments below.',
      bg: '#fee2e2',
      text: '#991b1b',
      border: '#fca5a5',
    },
    PUBLISHED: {
      label: 'Published',
      heading: 'Your Manuscript Is Published',
      intro: 'Your manuscript has been published in Advances in Medicine and Health Sciences Journal.',
      bg: '#dcfce7',
      text: '#166534',
      border: '#86efac',
    },
    WITHDRAWN: {
      label: 'Withdrawn',
      heading: 'Manuscript Withdrawn',
      intro: 'Your manuscript has been withdrawn from the editorial process.',
      bg: '#f1f5f9',
      text: '#334155',
      border: '#cbd5e1',
    },
  };

  const meta = statusMeta[status] || statusMeta.SUBMITTED;
  const subject = `${meta.heading}: ${title}`;
  const doi = options.doi ? escapeHtml(options.doi) : null;
  const volumeLabel = options.volumeLabel ? escapeHtml(options.volumeLabel) : null;
  const articleUrl = options.articleUrl || `${process.env.NEXTAUTH_URL}/dashboard/manuscripts`;

  return {
    subject,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: 700;">Advances in Medicine and Health Sciences Journal</h1>
  </div>
  <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <h2 style="color: #0f172a; margin: 0 0 16px; font-size: 24px;">${meta.heading}</h2>
    <p style="color: #475569; margin: 0 0 24px; font-size: 16px;">Dear ${escapeHtml(firstName)},</p>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">${meta.intro}</p>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <p style="margin: 0 0 8px; color: #0f172a; font-weight: 600;">Manuscript ID: ${escapeHtml(manuscriptId)}</p>
      <p style="margin: 0 0 8px; color: #475569;">Title: ${escapeHtml(title)}</p>
      ${volumeLabel ? `<p style="margin: 0 0 8px; color: #475569;">Issue: ${volumeLabel}</p>` : ''}
      ${doi ? `<p style="margin: 0 0 8px; color: #475569;">DOI: <strong>${doi}</strong></p>` : ''}
      <p style="margin: 0; color: #475569;">Status: <span style="background: ${meta.bg}; color: ${meta.text}; border: 1px solid ${meta.border}; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 600;">${meta.label}</span></p>
    </div>
    ${options.notes ? `
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <h3 style="color: #0f172a; margin: 0 0 12px; font-size: 16px;">Editor Comments:</h3>
      <p style="color: #475569; margin: 0; white-space: pre-wrap;">${escapeHtml(options.notes)}</p>
    </div>
    ` : ''}
    <div style="text-align: center; margin: 32px 0;">
      <a href="${articleUrl}" style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); color: #fbbf24; padding: 16px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; display: inline-block; border: 2px solid #fbbf24;">${status === 'PUBLISHED' ? 'View Your Article' : 'View Manuscript'}</a>
    </div>
    <p style="color: #475569; margin: 24px 0 0; font-size: 16px;">You can track the progress of your manuscript from your <a href="${process.env.NEXTAUTH_URL}/dashboard/manuscripts" style="color: #0f172a; font-weight: 600;">author dashboard</a>.</p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center;">Advances in Medicine and Health Sciences Journal</p>
  </div>
</body>
</html>
    `,
  };
}

export function getAccountWelcomeEmailTemplate(firstName: string, role: string): { subject: string; html: string } {
  const dashboardUrl = `${process.env.NEXTAUTH_URL}/dashboard`;

  return {
    subject: 'Welcome to AMHSJ — your account has been created',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: 700;">Advances in Medicine and Health Sciences Journal</h1>
    <p style="color: #94a3b8; margin: 8px 0 0; font-size: 14px;">AMHSJ</p>
  </div>
  <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <h2 style="color: #0f172a; margin: 0 0 16px; font-size: 24px;">Welcome, ${escapeHtml(firstName)}!</h2>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">Your <strong>${escapeHtml(role.toLowerCase())}</strong> account on <strong>Advances in Medicine and Health Sciences Journal</strong> has been created successfully.</p>
    <p style="color: #475569; margin: 0 0 24px; font-size: 16px;">Please check your inbox for a verification email to activate your account. Once verified you can submit manuscripts and track every editorial decision from your dashboard.</p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${dashboardUrl}" style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); color: #fbbf24; padding: 16px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; display: inline-block; border: 2px solid #fbbf24;">Go to Dashboard</a>
    </div>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center;">Advances in Medicine and Health Sciences Journal</p>
  </div>
</body>
</html>
    `,
  };
}

export function getEditorAssignedEmailTemplate(
  manuscriptId: string,
  title: string,
  firstName: string,
  editorName: string
): { subject: string; html: string } {
  return {
    subject: `An Editor Has Been Assigned to Your Manuscript: ${title}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: 700;">Advances in Medicine and Health Sciences Journal</h1>
  </div>
  <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <h2 style="color: #0f172a; margin: 0 0 16px; font-size: 24px;">Editor Assigned to Your Manuscript</h2>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">Dear ${escapeHtml(firstName)},</p>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">An editor has been assigned to your manuscript submitted to <strong>Advances in Medicine and Health Sciences Journal</strong>. You will be notified at every stage of the editorial process.</p>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <p style="margin: 0 0 8px; color: #0f172a; font-weight: 600;">Manuscript ID: ${escapeHtml(manuscriptId)}</p>
      <p style="margin: 0 0 8px; color: #475569;">Title: ${escapeHtml(title)}</p>
      <p style="margin: 0; color: #475569;">Handling Editor: <strong>${escapeHtml(editorName)}</strong></p>
      <p style="margin: 8px 0 0; color: #475569;">Status: <span style="background: #dbeafe; color: #1e40af; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 600;">Under Editorial Review</span></p>
    </div>
    <p style="color: #475569; margin: 24px 0 0; font-size: 16px;">Log in to your <a href="${process.env.NEXTAUTH_URL}/dashboard/manuscripts" style="color: #0f172a; font-weight: 600;">author dashboard</a> to follow the progress of your manuscript.</p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center;">Advances in Medicine and Health Sciences Journal</p>
  </div>
</body>
</html>
    `,
  };
}

export function getEditorAssignmentNoticeEmailTemplate(
  manuscriptId: string,
  title: string,
  editorFirstName: string,
  authorName: string
): { subject: string; html: string } {
  return {
    subject: `Manuscript Assigned to You: ${title}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: 700;">Advances in Medicine and Health Sciences Journal</h1>
  </div>
  <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <h2 style="color: #0f172a; margin: 0 0 16px; font-size: 24px;">Manuscript Assigned to You</h2>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">Dear Dr. ${escapeHtml(editorFirstName)},</p>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">You have been assigned as the handling editor for the following manuscript submitted to <strong>Advances in Medicine and Health Sciences Journal</strong>.</p>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <p style="margin: 0 0 8px; color: #0f172a; font-weight: 600;">Manuscript ID: ${escapeHtml(manuscriptId)}</p>
      <p style="margin: 0 0 8px; color: #475569;">Title: ${escapeHtml(title)}</p>
      <p style="margin: 0; color: #475569;">Submitted by: ${escapeHtml(authorName)}</p>
    </div>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${process.env.NEXTAUTH_URL}/editor/manuscripts" style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); color: #fbbf24; padding: 16px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; display: inline-block; border: 2px solid #fbbf24;">Open Editorial Dashboard</a>
    </div>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center;">Advances in Medicine and Health Sciences Journal</p>
  </div>
</body>
</html>
    `,
  };
}

export function getEditorialBoardCredentialsEmailTemplate(
  firstName: string,
  email: string,
  temporaryPassword: string,
  roleLabel: string
): { subject: string; html: string } {
  const loginUrl = `${process.env.NEXTAUTH_URL}/login`;
  return {
    subject: 'Your AMHSJ Editorial Board Account',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: 700;">Advances in Medicine and Health Sciences Journal</h1>
    <p style="color: #94a3b8; margin: 8px 0 0; font-size: 14px;">AMHSJ</p>
  </div>
  <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <h2 style="color: #0f172a; margin: 0 0 16px; font-size: 24px;">Your Editorial Account Is Ready</h2>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">Dear ${escapeHtml(firstName)},</p>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">An editorial account (<strong>${escapeHtml(roleLabel)}</strong>) has been created for you on <strong>Advances in Medicine and Health Sciences Journal</strong>.</p>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <p style="margin: 0 0 8px; color: #475569;">Email: <strong style="color: #0f172a;">${escapeHtml(email)}</strong></p>
      <p style="margin: 0; color: #475569;">Temporary password: <strong style="color: #0f172a;">${escapeHtml(temporaryPassword)}</strong></p>
    </div>
    <p style="color: #475569; margin: 0 0 24px; font-size: 14px;">For security, please sign in and change your password after your first login.</p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${loginUrl}" style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); color: #fbbf24; padding: 16px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; display: inline-block; border: 2px solid #fbbf24;">Sign In</a>
    </div>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center;">Advances in Medicine and Health Sciences Journal</p>
  </div>
</body>
</html>
    `,
  };
}

export function getPublicationEmailTemplate(
  manuscriptId: string,
  title: string,
  firstName: string,
  doi: string,
  volumeLabel: string,
  articleUrl: string
): { subject: string; html: string } {
  return {
    subject: `Your Manuscript Has Been Published: ${title}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: 700;">Advances in Medicine and Health Sciences Journal</h1>
  </div>
  <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
    <h2 style="color: #0f172a; margin: 0 0 16px; font-size: 24px;">Congratulations — Your Manuscript Is Published</h2>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">Dear ${escapeHtml(firstName)},</p>
    <p style="color: #475569; margin: 0 0 16px; font-size: 16px;">Your manuscript has been published in <strong>Advances in Medicine and Health Sciences Journal</strong>.</p>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <p style="margin: 0 0 8px; color: #0f172a; font-weight: 600;">Manuscript ID: ${escapeHtml(manuscriptId)}</p>
      <p style="margin: 0 0 8px; color: #475569;">Title: ${escapeHtml(title)}</p>
      <p style="margin: 0 0 8px; color: #475569;">Issue: ${escapeHtml(volumeLabel)}</p>
      <p style="margin: 0; color: #475569;">DOI: <strong>${escapeHtml(doi)}</strong></p>
      <p style="margin: 8px 0 0; color: #475569;">Status: <span style="background: #dcfce7; color: #166534; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 600;">Published</span></p>
    </div>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${articleUrl}" style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); color: #fbbf24; padding: 16px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; display: inline-block; border: 2px solid #fbbf24;">View Your Article</a>
    </div>
    <p style="color: #475569; margin: 24px 0 0; font-size: 16px;">Thank you for publishing with us. You can manage your submission from your <a href="${process.env.NEXTAUTH_URL}/dashboard/manuscripts" style="color: #0f172a; font-weight: 600;">author dashboard</a>.</p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center;">Advances in Medicine and Health Sciences Journal</p>
  </div>
</body>
</html>
    `,
  };
}