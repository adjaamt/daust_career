const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const {
  User,
  Student,
  OrgRep,
  ProfSupervisor,
  CareerStaff,
  AcadSupervisor,
  Organization,
} = require('../models');
const { sendVerificationEmail, sendInvitationEmail } = require('../utils/email');

const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    let user = await User.findOne({ where: { email } });

    // --- MOCK LDAP JIT AUTO-PROVISIONING ---
    if (!user) {
      const password_hash = await bcrypt.hash(password, 12);
      if (email === 'careerservices@daust.org') {
        user = await User.create({ email, password_hash, role: 'CAREER_STAFF', is_active: true, is_verified: true });
        await CareerStaff.create({ user_id: user.user_id, faculty_id: 'CS-STAFF-ADMIN', division: 'Career Services Office', full_name: 'DAUST Career Service' });
        console.log(`[LDAP Mock] Auto-provisioned Career Services: ${email}`);
      } else if (email.endsWith('@daust.org')) {
        user = await User.create({ email, password_hash, role: 'ACAD_SUPERVISOR', is_active: true, is_verified: true });
        // Format faculty_id safely
        const slug = email.split('@')[0];
        await AcadSupervisor.create({ user_id: user.user_id, faculty_id: `FAC-${slug.toUpperCase()}`, division: 'Engineering Department', full_name: slug.charAt(0).toUpperCase() + slug.slice(1) });
        console.log(`[LDAP Mock] Auto-provisioned Professor: ${email}`);
      } else if (email.endsWith('@mydaust.org')) {
        user = await User.create({ email, password_hash, role: 'STUDENT', is_active: true, is_verified: true });
        const slug = email.split('@')[0];
        await Student.create({ user_id: user.user_id, department: 'Computer Science Engineering', academic_option: 'Software Engineering', full_name: slug.charAt(0).toUpperCase() + slug.slice(1) });
        console.log(`[LDAP Mock] Auto-provisioned Student: ${email}`);
      } else {
        return res.status(401).json({ error: true, message: 'Invalid email or password.' });
      }
    } else {
      // User exists, verify password
      const passwordMatch = await bcrypt.compare(password, user.password_hash);
      if (!passwordMatch) {
        // Mock LDAP Password Synchronizer
        if (email.endsWith('@daust.org') || email.endsWith('@mydaust.org')) {
          const newHash = await bcrypt.hash(password, 12);
          user.password_hash = newHash;
          await user.save();
          console.log(`[LDAP Mock] Password synchronized for DAUST user: ${email}`);
        } else {
          return res.status(401).json({ error: true, message: 'Invalid email or password.' });
        }
      }
    }

    if (!user.is_active) {
      return res.status(403).json({ error: true, message: 'Account deactivated.' });
    }
    if (!user.is_verified) {
      return res.status(403).json({ error: true, message: 'Account not verified. Please verify your email first.' });
    }

    let profile_id = null;
    let full_name = 'User';
    
    if (user.role === 'STUDENT') {
      const p = await Student.findOne({ where: { user_id: user.user_id } });
      profile_id = p?.student_id;
      full_name = p?.full_name || email.split('@')[0];
    } else if (user.role === 'ORG_REP') {
      const p = await OrgRep.findOne({ where: { user_id: user.user_id } });
      profile_id = p?.rep_id;
      full_name = p?.full_name || 'Organization Representative';
    } else if (user.role === 'PROF_SUPERVISOR') {
      const p = await ProfSupervisor.findOne({ where: { user_id: user.user_id } });
      profile_id = p?.prof_supervisor_id;
      full_name = p?.full_name || 'Professional Supervisor';
    } else if (user.role === 'CAREER_STAFF') {
      const p = await CareerStaff.findOne({ where: { user_id: user.user_id } });
      profile_id = p?.staff_id;
      full_name = p?.full_name || 'Career Staff';
    } else if (user.role === 'ACAD_SUPERVISOR') {
      const p = await AcadSupervisor.findOne({ where: { user_id: user.user_id } });
      profile_id = p?.acad_supervisor_id;
      full_name = p?.full_name || 'Academic Professor';
    }

    const payload = { user_id: user.user_id, email: user.email, role: user.role, profile_id, full_name };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });

    return res.status(200).json({ token, user: payload });
  } catch (err) {
    console.error('[auth.controller] login error:', err);
    return res.status(500).json({ error: true, message: 'Server error during authentication.' });
  }
};

const logout = (req, res) => {
  return res.status(200).json({ error: false, message: 'Logged out successfully.' });
};

// 1. Self Registration for DAUST Members
const registerDaust = async (req, res) => {
  const { email, password, role, name, department } = req.body;
  try {
    if (role === 'STUDENT' && !email.endsWith('@mydaust.org')) {
      return res.status(400).json({ error: true, message: 'Students must use an @mydaust.org email.' });
    }
    if (role === 'ACAD_SUPERVISOR' && !email.endsWith('@daust.org')) {
      return res.status(400).json({ error: true, message: 'Professors must use an @daust.org email.' });
    }

    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(400).json({ error: true, message: 'Email already exists.' });

    const password_hash = await bcrypt.hash(password, 12);
    const token = crypto.randomBytes(32).toString('hex');

    const user = await User.create({ 
      email, 
      password_hash, 
      role, 
      is_active: true,
      is_verified: false,
      verification_token: token
    });

    if (role === 'STUDENT') {
      await Student.create({ 
        user_id: user.user_id, 
        full_name: name || email.split('@')[0], 
        department: department || 'Computer Science Engineering', 
        academic_option: 'General' 
      });
    } else if (role === 'ACAD_SUPERVISOR') {
      await AcadSupervisor.create({ 
        user_id: user.user_id, 
        full_name: name || email.split('@')[0], 
        faculty_id: 'FAC-' + crypto.randomBytes(4).toString('hex').toUpperCase(), 
        division: department || 'Engineering Department' 
      });
    }

    await sendVerificationEmail(email, token);

    return res.status(201).json({ error: false, message: 'Registration successful! Verification email logged in server console.' });
  } catch (err) {
    console.error('[auth.controller] registerDaust error:', err);
    return res.status(500).json({ error: true, message: 'Server error during registration.' });
  }
};

// 2. Career Services Provisioning (Register OrgReps or others)
const register = async (req, res) => {
  const { email, role, name, department, corporate_name } = req.body;
  try {
    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(400).json({ error: true, message: 'Email already exists.' });

    const token = crypto.randomBytes(32).toString('hex');
    const tempPasswordHash = await bcrypt.hash('Default@123', 12);

    const user = await User.create({ 
      email, 
      password_hash: tempPasswordHash, 
      role, 
      is_active: true,
      is_verified: false, // Must accept invitation first
      verification_token: token
    });

    let roleLabel = role;
    if (role === 'STUDENT') {
      roleLabel = 'Student';
      await Student.create({ 
        user_id: user.user_id, 
        full_name: name || email.split('@')[0],
        department: department || 'Computer Science Engineering', 
        academic_option: 'Unknown' 
      });
    } else if (role === 'ORG_REP') {
      roleLabel = 'Organization Representative';
      const regNum = 'REG-' + crypto.randomBytes(4).toString('hex').toUpperCase();
      const org = await Organization.create({ 
        corporate_name: corporate_name || 'New Corporate Partner', 
        industry_sector: 'Technology', 
        registration_number: regNum, 
        corporate_address: 'N/A' 
      });
      await OrgRep.create({ 
        user_id: user.user_id, 
        organization_id: org.organization_id, 
        full_name: name || 'Representative', 
        job_title: 'HR Manager', 
        contact_phone: 'N/A', 
        corporate_email: email, 
        department: 'Human Resources' 
      });
    } else if (role === 'PROF_SUPERVISOR') {
      roleLabel = 'Professional Supervisor';
      const regNum = 'REG-' + crypto.randomBytes(4).toString('hex').toUpperCase();
      const org = await Organization.create({ 
        corporate_name: corporate_name || 'Corporate Host', 
        industry_sector: 'Engineering', 
        registration_number: regNum, 
        corporate_address: 'N/A' 
      });
      await ProfSupervisor.create({ 
        user_id: user.user_id, 
        organization_id: org.organization_id, 
        full_name: name || 'Field supervisor', 
        corporate_email: email, 
        department: department || 'Engineering', 
        technical_team: 'Tech Team', 
        field_position: 'Field Supervisor' 
      });
    } else if (role === 'ACAD_SUPERVISOR') {
      roleLabel = 'Academic Supervisor';
      await AcadSupervisor.create({ 
        user_id: user.user_id, 
        full_name: name || email.split('@')[0], 
        faculty_id: 'FAC-' + crypto.randomBytes(4).toString('hex').toUpperCase(), 
        division: department || 'Computer Science' 
      });
    }

    await sendInvitationEmail(email, token, roleLabel);

    return res.status(201).json({ error: false, message: 'Invitation link logged successfully in backend console.' });
  } catch (err) {
    console.error('[auth.controller] register error:', err);
    return res.status(500).json({ error: true, message: 'Server error during provisioning.' });
  }
};

const verifyEmail = async (req, res) => {
  const { token } = req.body;
  try {
    const user = await User.findOne({ where: { verification_token: token } });
    if (!user) return res.status(400).json({ error: true, message: 'Invalid or expired verification token.' });

    user.is_verified = true;
    user.verification_token = null;
    await user.save();

    return res.status(200).json({ error: false, message: 'Email verified successfully! You can now log in.' });
  } catch (err) {
    console.error('[auth.controller] verifyEmail error:', err);
    return res.status(500).json({ error: true, message: 'Server error during verification.' });
  }
};

const acceptInvite = async (req, res) => {
  const { token, password } = req.body;
  try {
    const user = await User.findOne({ where: { verification_token: token } });
    if (!user) return res.status(400).json({ error: true, message: 'Invalid or expired invitation token.' });

    const password_hash = await bcrypt.hash(password, 12);
    user.password_hash = password_hash;
    user.is_verified = true;
    user.verification_token = null;
    await user.save();

    return res.status(200).json({ error: false, message: 'Invitation accepted! Password set successfully. You can now log in.' });
  } catch (err) {
    console.error('[auth.controller] acceptInvite error:', err);
    return res.status(500).json({ error: true, message: 'Server error during invite acceptance.' });
  }
};

const forgotPassword = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(404).json({ error: true, message: 'User not found.' });
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    user.verification_token = code; // Re-use token slot for recovery code
    await user.save();
    
    // Log using simulated email tray
    const { getMailLogs } = require('../utils/email');
    const mailStore = getMailLogs();
    mailStore.unshift({
      id: Date.now() + Math.random().toString(36).substr(2, 5),
      timestamp: new Date(),
      to: email,
      subject: "DAUST IPTS - Password Recovery Request",
      content: `Verification code to reset your password is: <strong>${code}</strong>`,
      type: "RECOVERY"
    });
    console.log(`🔑 [Password Reset] Mock verification code for ${email}: ${code}`);
    return res.status(200).json({ error: false, message: 'Recovery code logged in server console and simulated mail log.' });
  } catch (err) {
    console.error('[auth.controller] forgotPassword error:', err);
    return res.status(500).json({ error: true, message: 'Server error during password recovery initiation.' });
  }
};

const resetPassword = async (req, res) => {
  const { email, code, newPassword } = req.body;
  try {
    const user = await User.findOne({ where: { email, verification_token: code } });
    if (!user) return res.status(400).json({ error: true, message: 'Invalid email or verification code.' });
    user.password_hash = await bcrypt.hash(newPassword, 12);
    user.verification_token = null;
    await user.save();
    return res.status(200).json({ error: false, message: 'Password reset successfully!' });
  } catch (err) {
    console.error('[auth.controller] resetPassword error:', err);
    return res.status(500).json({ error: true, message: 'Server error during password reset.' });
  }
};

module.exports = { login, logout, registerDaust, register, verifyEmail, acceptInvite, forgotPassword, resetPassword };

