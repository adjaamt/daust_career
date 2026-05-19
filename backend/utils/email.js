const sendVerificationEmail = async (toEmail, token) => {
  const link = `http://localhost:5173/verify-email?token=${token}`;
  console.log('\n=============================================================');
  console.log(`✉️  [MOCK EMAIL] Verification Email Sent To: ${toEmail}`);
  console.log(`🔗  Verification Link: ${link}`);
  console.log('=============================================================\n');
  return true;
};

const sendInvitationEmail = async (toEmail, token, roleLabel) => {
  const link = `http://localhost:5173/accept-invite?token=${token}`;
  console.log('\n=============================================================');
  console.log(`✉️  [MOCK EMAIL] Invitation Email Sent To: ${toEmail}`);
  console.log(`👤  Role Assigned: ${roleLabel}`);
  console.log(`🔗  Accept Link: ${link}`);
  console.log('=============================================================\n');
  return true;
};

module.exports = {
  sendVerificationEmail,
  sendInvitationEmail,
};
