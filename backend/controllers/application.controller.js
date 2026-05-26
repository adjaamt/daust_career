const { Op } = require('sequelize');
const { Student, Opportunity, Application, Organization, OrgRep, Placement } = require('../models');

const VALID_APPLICATION_TRANSITIONS = {
  PENDING:   ['RETRACTED', 'OFFERED', 'REJECTED'],
  OFFERED:   ['ACCEPTED', 'DECLINED'],
  RETRACTED: [], ACCEPTED: [], DECLINED: [], REJECTED: [],
};

const getStudentProfile = async (req, res) => {
  try {
    if (req.user.role !== 'STUDENT') return res.status(403).json({ error: true, message: 'Access denied.', code: 'AUTH_INSUFFICIENT_ROLE' });
    const student = await Student.findOne({ where: { user_id: req.user.user_id } });
    if (!student) return res.status(404).json({ error: true, message: 'Student profile not found.', code: 'RESOURCE_NOT_FOUND' });
    return res.status(200).json({ error: false, data: student });
  } catch (err) {
    console.error('[application.controller] getStudentProfile:', err);
    return res.status(500).json({ error: true, message: 'Failed to retrieve profile.', code: 'SERVER_ERROR' });
  }
};

const updateStudentProfile = async (req, res) => {
  try {
    if (req.user.role !== 'STUDENT') return res.status(403).json({ error: true, message: 'Access denied.', code: 'AUTH_INSUFFICIENT_ROLE' });
    const student = await Student.findOne({ where: { user_id: req.user.user_id } });
    if (!student) return res.status(404).json({ error: true, message: 'Student profile not found.', code: 'RESOURCE_NOT_FOUND' });
    
    const { full_name, department, academic_option, skills_inventory, cv_url } = req.body;
    await student.update({
      ...(full_name !== undefined && { full_name }),
      ...(department !== undefined && { department }),
      ...(academic_option !== undefined && { academic_option }),
      ...(skills_inventory !== undefined && { skills_inventory }),
      ...(cv_url !== undefined && { cv_url }),
    });
    return res.status(200).json({ error: false, message: 'Profile updated successfully.', data: student });
  } catch (err) {
    console.error('[application.controller] updateStudentProfile:', err);
    return res.status(500).json({ error: true, message: 'Failed to update profile.', code: 'SERVER_ERROR' });
  }
};

const getOpportunities = async (req, res) => {
  try {
    const opportunities = await Opportunity.findAll({
      where: { status: 'ACTIVE' },
      include: [{ model: Organization, attributes: ['corporate_name', 'industry_sector', 'registration_number', 'corporate_address'] }],
      order: [['opportunity_id', 'DESC']],
    });
    return res.status(200).json({ error: false, data: opportunities });
  } catch (err) {
    console.error('[application.controller] getOpportunities:', err);
    return res.status(500).json({ error: true, message: 'Failed to retrieve opportunities.', code: 'SERVER_ERROR' });
  }
};

const createOpportunity = async (req, res) => {
  try {
    if (req.user.role !== 'ORG_REP') return res.status(403).json({ error: true, message: 'Only an OrgRep can post opportunities.' });
    const orgRep = await OrgRep.findOne({ where: { user_id: req.user.user_id } });
    if (!orgRep) return res.status(404).json({ error: true, message: 'OrgRep profile not found.', code: 'RESOURCE_NOT_FOUND' });
    
    const { job_title, description, available_slots, duration_months, tech_requirements } = req.body;
    const opportunity = await Opportunity.create({ 
      organization_id: orgRep.organization_id, 
      job_title, 
      description, 
      available_slots: parseInt(available_slots, 10) || 1, 
      duration_months: parseInt(duration_months, 10) || 3,
      tech_requirements: tech_requirements || '',
      status: 'ACTIVE' 
    });
    return res.status(201).json({ error: false, message: 'Opportunity created successfully.', data: opportunity });
  } catch (err) {
    console.error('[application.controller] createOpportunity:', err);
    return res.status(500).json({ error: true, message: 'Failed to create opportunity.', code: 'SERVER_ERROR' });
  }
};

const submitApplication = async (req, res) => {
  try {
    if (req.user.role !== 'STUDENT') return res.status(403).json({ error: true, message: 'Only students can apply.' });
    const student = await Student.findOne({ where: { user_id: req.user.user_id } });
    if (!student) return res.status(404).json({ error: true, message: 'Student profile not found.', code: 'RESOURCE_NOT_FOUND' });

    // Check if the student has an active placement (BR1 / Use Case Submit Application Step 3)
    const activePlacement = await Placement.findOne({
      where: {
        student_id: student.student_id,
        lifecycle_state: 'ACTIVE'
      }
    });
    if (activePlacement) {
      return res.status(400).json({
        error: true,
        message: 'Cannot submit application. You already have an active internship placement.',
        code: 'ACTIVE_PLACEMENT_EXISTS'
      });
    }

    const { opportunity_id } = req.body;
    const opportunity = await Opportunity.findByPk(opportunity_id);
    if (!opportunity) return res.status(404).json({ error: true, message: 'Opportunity not found.', code: 'RESOURCE_NOT_FOUND' });
    if (opportunity.status !== 'ACTIVE') return res.status(400).json({ error: true, message: 'This opportunity is no longer active.', code: 'OPPORTUNITY_CLOSED' });
    if (opportunity.available_slots <= 0) return res.status(400).json({ error: true, message: 'No available slots remaining.', code: 'NO_SLOTS_AVAILABLE' });

    const existing = await Application.findOne({ 
      where: { 
        student_id: student.student_id, 
        opportunity_id, 
        status: { [Op.notIn]: ['RETRACTED', 'REJECTED', 'DECLINED'] } 
      } 
    });
    if (existing) return res.status(409).json({ error: true, message: 'You already have a pending or active application for this opportunity.', code: 'DUPLICATE_APPLICATION' });

    const application = await Application.create({ 
      student_id: student.student_id, 
      opportunity_id, 
      status: 'PENDING', 
      submission_timestamp: new Date() 
    });
    return res.status(201).json({ error: false, message: 'Application submitted successfully.', data: application });
  } catch (err) {
    console.error('[application.controller] submitApplication:', err);
    return res.status(500).json({ error: true, message: 'Failed to submit application.', code: 'SERVER_ERROR' });
  }
};

const getMyApplications = async (req, res) => {
  try {
    if (req.user.role !== 'STUDENT') return res.status(403).json({ error: true, message: 'Only students can view applications.' });
    const student = await Student.findOne({ where: { user_id: req.user.user_id } });
    if (!student) return res.status(404).json({ error: true, message: 'Student profile not found.' });

    const applications = await Application.findAll({
      where: { student_id: student.student_id },
      include: [{ model: Opportunity, include: [{ model: Organization, attributes: ['corporate_name', 'industry_sector'] }] }],
      order: [['submission_timestamp', 'DESC']],
    });
    return res.status(200).json({ error: false, data: applications });
  } catch (err) {
    console.error('[application.controller] getMyApplications:', err);
    return res.status(500).json({ error: true, message: 'Failed to retrieve applications.', code: 'SERVER_ERROR' });
  }
};

const retractApplication = async (req, res) => {
  try {
    if (req.user.role !== 'STUDENT') return res.status(403).json({ error: true, message: 'Access denied.' });
    const student = await Student.findOne({ where: { user_id: req.user.user_id } });
    if (!student) return res.status(404).json({ error: true, message: 'Student profile not found.' });

    const application = await Application.findByPk(req.params.id);
    if (!application) return res.status(404).json({ error: true, message: 'Application not found.', code: 'RESOURCE_NOT_FOUND' });
    if (application.student_id !== student.student_id) return res.status(403).json({ error: true, message: 'You are not authorized to retract this application.', code: 'AUTH_OWNERSHIP_VIOLATION' });
    if (application.status !== 'PENDING') return res.status(400).json({ error: true, message: `Cannot retract application in status '${application.status}'.`, code: 'INVALID_STATE_TRANSITION' });

    await application.update({ status: 'RETRACTED' });
    return res.status(200).json({ error: false, message: 'Application retracted successfully.', data: application });
  } catch (err) {
    console.error('[application.controller] retractApplication:', err);
    return res.status(500).json({ error: true, message: 'Failed to retract application.', code: 'SERVER_ERROR' });
  }
};

const extendOffer = async (req, res, application, allowed) => {
  if (req.user.role !== 'ORG_REP') return res.status(403).json({ error: true, message: 'Only corporate representatives can extend offers.', code: 'AUTH_INSUFFICIENT_ROLE' });
  if (!allowed.includes('OFFERED')) return res.status(400).json({ error: true, message: `Invalid transition to 'OFFERED'.`, code: 'INVALID_STATE_TRANSITION' });

  await application.update({ status: 'OFFERED' });
  return res.status(200).json({ error: false, message: 'Offer extended successfully.', data: application });
};

const acceptOffer = async (req, res, application, allowed, student) => {
  if (application.student_id !== student.student_id) return res.status(403).json({ error: true, message: 'Not authorized for this application.', code: 'AUTH_OWNERSHIP_VIOLATION' });
  if (!allowed.includes('ACCEPTED')) return res.status(400).json({ error: true, message: `Invalid transition to 'ACCEPTED'.`, code: 'INVALID_STATE_TRANSITION' });

  await application.update({ status: 'ACCEPTED' });

  // Spawn placement in PENDING_APPROVAL status (as per Use Case 6 / Sequence 2)
  const { Placement } = require('../models');
  await Placement.create({
    student_id: application.student_id,
    organization_id: application.Opportunity.organization_id,
    lifecycle_state: 'PENDING_APPROVAL',
    comments: `Offer accepted by student. Awaiting Career Services supervisor assignments & activation.`
  });
  console.log(`[Handshake] Accepted Offer! Pending Placement initialized for student_id: ${application.student_id}`);
  return res.status(200).json({ error: false, message: 'Offer accepted successfully.', data: application });
};

const handshake = async (req, res) => {
  try {
    const { action } = req.body;
    const application = await Application.findByPk(req.params.id, { 
      include: [{ model: Opportunity, include: [Organization] }, { model: Student }] 
    });
    if (!application) return res.status(404).json({ error: true, message: 'Application not found.', code: 'RESOURCE_NOT_FOUND' });

    const currentStatus = application.status;
    const allowed = VALID_APPLICATION_TRANSITIONS[currentStatus] || [];

    if (action === 'OFFER') {
      return await extendOffer(req, res, application, allowed);
    }

    if (action === 'ACCEPT' || action === 'DECLINE') {
      if (req.user.role !== 'STUDENT') return res.status(403).json({ error: true, message: 'Only the candidate student can accept or decline offers.', code: 'AUTH_INSUFFICIENT_ROLE' });
      
      const student = await Student.findOne({ where: { user_id: req.user.user_id } });
      if (application.student_id !== student.student_id) return res.status(403).json({ error: true, message: 'Not authorized for this application.', code: 'AUTH_OWNERSHIP_VIOLATION' });

      const targetStatus = action === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED';
      if (!allowed.includes(targetStatus)) return res.status(400).json({ error: true, message: `Invalid transition from '${currentStatus}' to '${targetStatus}'.`, code: 'INVALID_STATE_TRANSITION' });

      if (action === 'ACCEPT') {
        return await acceptOffer(req, res, application, allowed, student);
      } else {
        await application.update({ status: 'DECLINED' });
        return res.status(200).json({ error: false, message: 'Offer declined successfully.', data: application });
      }
    }

    return res.status(400).json({ error: true, message: `Unknown action '${action}'.`, code: 'INVALID_ACTION' });
  } catch (err) {
    console.error('[application.controller] handshake:', err);
    return res.status(500).json({ error: true, message: 'Failed to process handshake.', code: 'SERVER_ERROR' });
  }
};

const getOrgApplications = async (req, res) => {
  try {
    if (req.user.role !== 'ORG_REP') return res.status(403).json({ error: true, message: 'Access denied.' });
    const orgRep = await OrgRep.findOne({ where: { user_id: req.user.user_id } });
    if (!orgRep) return res.status(404).json({ error: true, message: 'OrgRep profile not found.' });

    const applications = await Application.findAll({
      include: [
        { model: Opportunity, where: { organization_id: orgRep.organization_id } },
        { model: Student, attributes: ['student_id', 'full_name', 'department', 'academic_option', 'skills_inventory', 'cv_url'] },
      ],
      order: [['submission_timestamp', 'DESC']],
    });
    return res.status(200).json({ error: false, data: applications });
  } catch (err) {
    console.error('[application.controller] getOrgApplications:', err);
    return res.status(500).json({ error: true, message: 'Failed to retrieve applications.', code: 'SERVER_ERROR' });
  }
};

const getOrgOpportunities = async (req, res) => {
  try {
    if (req.user.role !== 'ORG_REP') return res.status(403).json({ error: true, message: 'Access denied.' });
    const orgRep = await OrgRep.findOne({ where: { user_id: req.user.user_id } });
    if (!orgRep) return res.status(404).json({ error: true, message: 'OrgRep profile not found.' });

    const opportunities = await Opportunity.findAll({
      where: { organization_id: orgRep.organization_id },
      order: [['opportunity_id', 'DESC']],
    });
    return res.status(200).json({ error: false, data: opportunities });
  } catch (err) {
    console.error('[application.controller] getOrgOpportunities:', err);
    return res.status(500).json({ error: true, message: 'Failed to retrieve organization opportunities.', code: 'SERVER_ERROR' });
  }
};

const getAcceptedApplications = async (req, res) => {
  try {
    const applications = await Application.findAll({
      where: { status: 'ACCEPTED' },
      include: [
        { model: Opportunity, include: [Organization] },
        { model: Student, attributes: ['student_id', 'full_name', 'department', 'academic_option'] },
      ],
      order: [['submission_timestamp', 'DESC']],
    });
    return res.status(200).json({ error: false, data: applications });
  } catch (err) {
    console.error('[application.controller] getAcceptedApplications:', err);
    return res.status(500).json({ error: true, message: 'Failed to retrieve accepted applications.', code: 'SERVER_ERROR' });
  }
};

const updateOrgProfile = async (req, res) => {
  try {
    const orgRep = await OrgRep.findOne({ where: { user_id: req.user.user_id } });
    if (!orgRep) return res.status(404).json({ error: true, message: 'OrgRep profile not found.' });
    const org = await Organization.findByPk(orgRep.organization_id);
    if (!org) return res.status(404).json({ error: true, message: 'Organization profile not found.' });
    
    const { corporate_name, industry_sector, corporate_address, contact_phone, full_name, job_title } = req.body;
    await org.update({
      ...(corporate_name !== undefined && { corporate_name }),
      ...(industry_sector !== undefined && { industry_sector }),
      ...(corporate_address !== undefined && { corporate_address }),
    });
    await orgRep.update({
      ...(full_name !== undefined && { full_name }),
      ...(job_title !== undefined && { job_title }),
      ...(contact_phone !== undefined && { contact_phone }),
    });
    return res.status(200).json({ error: false, message: 'Corporate profile updated successfully.', data: { org, orgRep } });
  } catch (err) {
    console.error('[application.controller] updateOrgProfile:', err);
    return res.status(500).json({ error: true, message: 'Failed to update organization profile.', code: 'SERVER_ERROR' });
  }
};

const getOrgProfile = async (req, res) => {
  try {
    const orgRep = await OrgRep.findOne({ where: { user_id: req.user.user_id } });
    if (!orgRep) return res.status(404).json({ error: true, message: 'OrgRep profile not found.' });
    const org = await Organization.findByPk(orgRep.organization_id);
    if (!org) return res.status(404).json({ error: true, message: 'Organization profile not found.' });
    return res.status(200).json({ error: false, data: { org, orgRep } });
  } catch (err) {
    console.error('[application.controller] getOrgProfile:', err);
    return res.status(500).json({ error: true, message: 'Failed to retrieve organization profile.', code: 'SERVER_ERROR' });
  }
};

module.exports = {
  getStudentProfile,
  updateStudentProfile,
  getOpportunities,
  createOpportunity,
  submitApplication,
  getMyApplications,
  retractApplication,
  handshake,
  getOrgApplications,
  getOrgOpportunities,
  getAcceptedApplications,
  extendOffer,
  acceptOffer,
  updateOrgProfile,
  getOrgProfile
};
