const mailStore = [];

const getMailLogs = () => mailStore;

const sendVerificationEmail = async (toEmail, token) => {
  const link = `http://localhost:5173/verify-email?token=${token}`;
  mailStore.unshift({
    id: Date.now() + Math.random().toString(36).substr(2, 5),
    timestamp: new Date(),
    to: toEmail,
    subject: "DAUST IPTS - Account Verification Request",
    content: `Welcome to the DAUST Internship Portal! Verify your email by clicking: <a href="${link}" class="text-indigo-400 underline">${link}</a>`,
    type: "VERIFICATION"
  });
  console.log(`✉️  [MOCK EMAIL] Verification Email Sent To: ${toEmail}`);
  return true;
};

const sendInvitationEmail = async (toEmail, token, roleLabel) => {
  const link = `http://localhost:5173/accept-invite?token=${token}`;
  mailStore.unshift({
    id: Date.now() + Math.random().toString(36).substr(2, 5),
    timestamp: new Date(),
    to: toEmail,
    subject: `DAUST IPTS - Invitation to register as ${roleLabel}`,
    content: `You have been invited as a <strong>${roleLabel}</strong>. Click here to accept: <a href="${link}" class="text-indigo-400 underline">${link}</a>`,
    type: "INVITATION"
  });
  console.log(`✉️  [MOCK EMAIL] Invitation Email Sent To: ${toEmail}`);
  return true;
};

module.exports = {
  sendVerificationEmail,
  sendInvitationEmail,
  getMailLogs,
};

