const { Op } = require('sequelize');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const {
  Placement,
  Student,
  Organization,
  AcadSupervisor,
  CareerStaff,
  ProfSupervisor,
  Opportunity,
  Application,
  FinalEvaluation,
  User,
} = require('../models');
const { sendInvitationEmail } = require('../utils/email');
const { logAudit } = require('../utils/audit');

const isPlacementFrozen = (state) => ['COMPLETED', 'TERMINATED'].includes(state);

const getPendingPlacements = async (req, res) => {
  try {
    const placements = await Placement.findAll({
      where: { lifecycle_state: 'PENDING_APPROVAL' },
      include: [
        { model: Student },
        { model: Organization },
        { model: AcadSupervisor, as: 'AcademicSupervisor' },
        { model: ProfSupervisor, as: 'ProfessionalSupervisor' },
      ],
    });
    return res.status(200).json({ error: false, data: placements });
  } catch (err) {
    console.error('[placement.controller] getPendingPlacements:', err);
    return res.status(500).json({ error: true, message: 'Failed to retrieve pending placements.', code: 'SERVER_ERROR' });
  }
};

const getAllPlacements = async (req, res) => {
  try {
    let where = {};
    if (req.user.role === 'STUDENT') {
      const student = await Student.findOne({ where: { user_id: req.user.user_id } });
      where.student_id = student ? student.student_id : null;
    }
    if (req.user.role === 'PROF_SUPERVISOR') {
      const prof = await ProfSupervisor.findOne({ where: { user_id: req.user.user_id } });
      where.professional_supervisor_id = prof ? prof.prof_supervisor_id : null;
    }
    if (req.user.role === 'ACAD_SUPERVISOR') {
      const acad = await AcadSupervisor.findOne({ where: { user_id: req.user.user_id } });
      where.academic_supervisor_id = acad ? acad.acad_supervisor_id : null;
    }
    if (req.user.role === 'ORG_REP') {
      const rep = await require('../models').OrgRep.findOne({ where: { user_id: req.user.user_id } });
      where.organization_id = rep ? rep.organization_id : null;
    }

    const placements = await Placement.findAll({
      where,
      include: [
        { model: Student },
        { model: Organization },
        { model: AcadSupervisor, as: 'AcademicSupervisor' },
        { model: ProfSupervisor, as: 'ProfessionalSupervisor' },
        { model: require('../models').WeeklyReport },
        { model: require('../models').FinalEvaluation }
      ],
      order: [['placement_id', 'DESC']],
    });
    return res.status(200).json({ error: false, data: placements });
  } catch (err) {
    console.error('[placement.controller] getAllPlacements:', err);
    return res.status(500).json({ error: true, message: 'Failed to retrieve placements.', code: 'SERVER_ERROR' });
  }
};

const reviewPlacement = async (req, res) => {
  try {
    const placement = await Placement.findByPk(req.params.id);
    if (!placement) return res.status(404).json({ error: true, message: 'Placement not found.', code: 'RESOURCE_NOT_FOUND' });

    if (placement.lifecycle_state !== 'PENDING_APPROVAL') {
      return res.status(400).json({
        error: true,
        message: `Placement must be pending to be reviewed. Current state: '${placement.lifecycle_state}'.`,
        code: 'INVALID_STATE_TRANSITION',
      });
    }

    const { status, comments } = req.body;
    if (!['ACTIVE', 'REVISION_REQUIRED', 'TERMINATED'].includes(status)) {
      return res.status(400).json({ error: true, message: "Status must be 'ACTIVE', 'REVISION_REQUIRED' or 'TERMINATED'." });
    }

    // Academic and Professional supervisor must be assigned
    if (status === 'ACTIVE') {
      if (!placement.academic_supervisor_id || !placement.professional_supervisor_id) {
        return res.status(400).json({
          error: true,
          message: 'Cannot activate placement. Both an Academic Supervisor and a Professional Supervisor must be appointed first.',
          code: 'SUPERVISORS_NOT_ASSIGNED',
        });
      }

      // Programmatic Exclusivity Check
      const activePlacement = await Placement.findOne({
        where: {
          student_id: placement.student_id,
          lifecycle_state: 'ACTIVE'
        }
      });
      if (activePlacement) {
        return res.status(409).json({
          error: true,
          message: 'Student already has an ACTIVE placement. Mutual exclusivity prevents multiple active contracts.',
          code: 'DUPLICATE_ACTIVE_PLACEMENT'
        });
      }
    }

    const staff = await CareerStaff.findOne({ where: { user_id: req.user.user_id } });
    const previousState = placement.lifecycle_state;

    await placement.update({
      lifecycle_state: status,
      career_staff_id: staff ? staff.staff_id : null,
      comments: comments || placement.comments
    });

    await logAudit(req, 'PLACEMENT_STATE_MUTATION', { placement_id: placement.placement_id, old_state: previousState, new_state: status, comments });

    return res.status(200).json({ error: false, message: `Placement state updated to '${status}'.`, data: placement });
  } catch (err) {
    console.error('[placement.controller] reviewPlacement:', err);
    return res.status(500).json({ error: true, message: 'Failed to review placement.', code: 'SERVER_ERROR' });
  }
};

const activatePlacement = async (req, res) => {
  req.body.status = 'ACTIVE';
  return await reviewPlacement(req, res);
};

const resubmitPlacement = async (req, res) => {
  try {
    const placement = await Placement.findByPk(req.params.id);
    if (!placement) return res.status(404).json({ error: true, message: 'Placement not found.' });

    const student = await Student.findOne({ where: { user_id: req.user.user_id } });
    if (!student || placement.student_id !== student.student_id) {
      return res.status(403).json({ error: true, message: 'You can only resubmit your own placements.' });
    }

    if (placement.lifecycle_state !== 'REVISION_REQUIRED') {
      return res.status(400).json({ error: true, message: 'Placement is not flagged for revision.' });
    }

    const { start_date, end_date } = req.body;
    await placement.update({
      lifecycle_state: 'PENDING_APPROVAL',
      start_date: start_date || placement.start_date,
      end_date: end_date || placement.end_date,
      comments: 'Placement resubmitted by student.'
    });

    return res.status(200).json({ error: false, message: 'Placement details resubmitted successfully.', data: placement });
  } catch (err) {
    console.error('[placement.controller] resubmitPlacement:', err);
    return res.status(500).json({ error: true, message: 'Failed to resubmit placement.', code: 'SERVER_ERROR' });
  }
};

const assignSupervisors = async (req, res) => {
  try {
    const placement = await Placement.findByPk(req.params.id);
    if (!placement) return res.status(404).json({ error: true, message: 'Placement not found.' });

    if (isPlacementFrozen(placement.lifecycle_state)) {
      return res.status(400).json({ error: true, message: 'Placement is frozen and cannot be modified.' });
    }

    const { acad_supervisor_id, professional_supervisor_id } = req.body;
    if (!acad_supervisor_id && !professional_supervisor_id) {
      return res.status(400).json({ error: true, message: 'At least one supervisor ID is required.' });
    }

    const updates = {};
    if (acad_supervisor_id) {
      const professor = await AcadSupervisor.findByPk(acad_supervisor_id);
      if (!professor) return res.status(404).json({ error: true, message: 'Academic professor not found.' });
      updates.academic_supervisor_id = acad_supervisor_id;
    }

    if (professional_supervisor_id) {
      const supervisor = await ProfSupervisor.findByPk(professional_supervisor_id);
      if (!supervisor) return res.status(404).json({ error: true, message: 'Professional supervisor not found.' });
      updates.professional_supervisor_id = professional_supervisor_id;
    }

    await placement.update(updates);

    await logAudit(req, 'COORDINATOR_REVIEW', { 
      placement_id: placement.placement_id, 
      assigned_academic_id: acad_supervisor_id || placement.academic_supervisor_id,
      assigned_professional_id: professional_supervisor_id || placement.professional_supervisor_id
    });

    return res.status(200).json({ error: false, message: 'Supervisors assigned successfully.', data: placement });
  } catch (err) {
    console.error('[placement.controller] assignSupervisors:', err);
    return res.status(500).json({ error: true, message: 'Failed to assign supervisors.', code: 'SERVER_ERROR' });
  }
};

const closePlacement = async (req, res) => {
  try {
    const placement = await Placement.findByPk(req.params.id, {
      include: [FinalEvaluation]
    });
    if (!placement) return res.status(404).json({ error: true, message: 'Placement not found.' });

    // If academic supervisor, verify they are explicitly assigned to this placement
    if (req.user.role === 'ACAD_SUPERVISOR') {
      const acad = await AcadSupervisor.findOne({ where: { user_id: req.user.user_id } });
      if (!acad || placement.academic_supervisor_id !== acad.acad_supervisor_id) {
        return res.status(403).json({
          error: true,
          message: 'Supervision Privacy: Only the assigned Academic Supervisor or Career Services can close this placement.',
          code: 'AUTH_SUPERVISOR_MISMATCH'
        });
      }
    }

    if (isPlacementFrozen(placement.lifecycle_state)) {
      return res.status(400).json({ error: true, message: 'Placement is already completed/closed.' });
    }
    if (placement.lifecycle_state !== 'ACTIVE') {
      return res.status(400).json({ error: true, message: 'Only active placements can be completed.' });
    }

    // Career Service validates final evaluation exists before closing
    if (!placement.FinalEvaluation) {
      return res.status(400).json({
        error: true,
        message: 'Placement cannot be closed. The Professional Supervisor must submit a final evaluation first.',
        code: 'FINAL_EVALUATION_MISSING'
      });
    }

    const { academic_grade } = req.body;
    if (academic_grade) {
      // Validate grade scale 0.00 to 20.00
      const numericGrade = parseFloat(academic_grade);
      if (isNaN(numericGrade) || numericGrade < 0 || numericGrade > 20) {
        return res.status(400).json({ error: true, message: 'Academic grade must be a number between 0.00 and 20.00.' });
      }
    }

    await placement.update({ 
      lifecycle_state: 'COMPLETED',
      academic_grade: academic_grade || null
    });

    await logAudit(req, 'PLACEMENT_STATE_MUTATION', { 
      placement_id: placement.placement_id, 
      old_state: 'ACTIVE', 
      new_state: 'COMPLETED',
      academic_grade
    });

    return res.status(200).json({ error: false, message: 'Placement validated and marked COMPLETED successfully.', data: placement });
  } catch (err) {
    console.error('[placement.controller] closePlacement:', err);
    return res.status(500).json({ error: true, message: 'Failed to close placement.', code: 'SERVER_ERROR' });
  }
};

const getProfessors = async (req, res) => {
  try {
    const professors = await AcadSupervisor.findAll();
    return res.status(200).json({ error: false, data: professors });
  } catch (err) {
    console.error('[placement.controller] getProfessors:', err);
    return res.status(500).json({ error: true, message: 'Failed to retrieve academic supervisors.', code: 'SERVER_ERROR' });
  }
};

const assignProfSupervisor = async (req, res) => {
  const { email, full_name } = req.body;
  try {
    const placement = await Placement.findByPk(req.params.id);
    if (!placement) return res.status(404).json({ error: true, message: 'Placement not found.' });

    if (isPlacementFrozen(placement.lifecycle_state)) {
      return res.status(400).json({ error: true, message: 'Placement is frozen.' });
    }
    if (!email) {
      return res.status(400).json({ error: true, message: 'Supervisor email is required.' });
    }

    let user = await User.findOne({ where: { email } });
    let profSup;

    if (user) {
      profSup = await ProfSupervisor.findOne({ where: { user_id: user.user_id } });
      if (!profSup) {
        profSup = await ProfSupervisor.create({
          user_id: user.user_id,
          organization_id: placement.organization_id,
          full_name: full_name || 'Professional Supervisor',
          corporate_email: email,
          department: 'Engineering',
          technical_team: 'Product Team',
          field_position: 'Mentor'
        });
      }
    } else {
      const token = crypto.randomBytes(32).toString('hex');
      const tempHash = await bcrypt.hash('Default@123', 12);

      user = await User.create({
        email,
        password_hash: tempHash,
        role: 'PROF_SUPERVISOR',
        is_active: true,
        is_verified: false,
        verification_token: token
      });

      profSup = await ProfSupervisor.create({
        user_id: user.user_id,
        organization_id: placement.organization_id,
        full_name: full_name || 'Professional Supervisor',
        corporate_email: email,
        department: 'Engineering',
        technical_team: 'Product Team',
        field_position: 'Mentor',
        invitation_token: token,
        is_invited: true
      });

      await sendInvitationEmail(email, token, 'Professional Supervisor');
    }

    await placement.update({ professional_supervisor_id: profSup.prof_supervisor_id });
    
    await logAudit(req, 'COORDINATOR_REVIEW', { 
      placement_id: placement.placement_id, 
      assigned_professional_id: profSup.prof_supervisor_id 
    });

    return res.status(200).json({ error: false, message: 'Professional supervisor invited and assigned successfully.', data: placement });
  } catch (err) {
    console.error('[placement.controller] assignProfSupervisor:', err);
    return res.status(500).json({ error: true, message: 'Failed to assign professional supervisor.', code: 'SERVER_ERROR' });
  }
};

module.exports = {
  getPendingPlacements,
  getAllPlacements,
  reviewPlacement,
  activatePlacement,
  resubmitPlacement,
  assignSupervisors,
  closePlacement,
  getProfessors,
  assignProfSupervisor
};
