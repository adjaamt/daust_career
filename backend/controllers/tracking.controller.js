const { Op } = require('sequelize');
const {
  WeeklyReport,
  Placement,
  FinalEvaluation,
  Student,
  Organization,
  AcadSupervisor,
  ProfSupervisor,
  User,
} = require('../models');
const { logAudit } = require('../utils/audit');

const isPlacementFrozen = (state) => ['COMPLETED', 'TERMINATED'].includes(state);

const submitWeeklyReport = async (req, res) => {
  try {
    const { placement_id, week_number, log_summary, hours_worked } = req.body;
    const placement = await Placement.findByPk(placement_id);
    if (!placement) return res.status(404).json({ error: true, message: 'Placement not found.', code: 'RESOURCE_NOT_FOUND' });

    const student = await Student.findOne({ where: { user_id: req.user.user_id } });
    if (!student || placement.student_id !== student.student_id) {
      return res.status(403).json({
        error: true,
        message: 'Ownership Verification: You can only submit logs for your own placement.',
        code: 'AUTH_OWNERSHIP_VIOLATION'
      });
    }

    if (isPlacementFrozen(placement.lifecycle_state)) {
      return res.status(400).json({
        error: true,
        message: 'Frozen Placement Guard: Cannot submit weekly logs on a completed/terminated placement.',
        code: 'PLACEMENT_FROZEN'
      });
    }

    if (placement.lifecycle_state !== 'ACTIVE') {
      return res.status(400).json({
        error: true,
        message: `Active Logging Constraint: Weekly progress logs can only be submitted for ACTIVE placements. Current state: '${placement.lifecycle_state}'.`,
        code: 'PLACEMENT_NOT_ACTIVE'
      });
    }

    const existing = await WeeklyReport.findOne({ where: { placement_id, week_number } });
    if (existing) {
      return res.status(409).json({ error: true, message: `A weekly report for week ${week_number} already exists.`, code: 'DUPLICATE_WEEKLY_REPORT' });
    }

    const report = await WeeklyReport.create({
      placement_id,
      week_number: parseInt(week_number, 10),
      log_summary,
      hours_worked: parseInt(hours_worked, 10) || 0,
      submitted_at: new Date(),
      professional_validated: false,
      academic_acknowledged: false,
    });

    return res.status(201).json({ error: false, message: 'Weekly progress log submitted successfully.', data: report });
  } catch (err) {
    console.error('[tracking.controller] submitWeeklyReport:', err);
    return res.status(500).json({ error: true, message: 'Failed to submit weekly report.', code: 'SERVER_ERROR' });
  }
};

const getReports = async (req, res) => {
  try {
    // Strict Supervision Information Privacy role verification
    const allowedRoles = ['STUDENT', 'PROF_SUPERVISOR', 'ACAD_SUPERVISOR', 'CAREER_STAFF'];
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: true,
        message: 'Supervision Information Privacy: Your role is unauthorized to retrieve student weekly logs.',
        code: 'AUTH_PRIVACY_BLOCKED'
      });
    }

    let placementWhere = {};
    if (req.user.role === 'STUDENT') {
      const student = await Student.findOne({ where: { user_id: req.user.user_id } });
      placementWhere.student_id = student ? student.student_id : null;
    }
    if (req.user.role === 'PROF_SUPERVISOR') {
      const prof = await ProfSupervisor.findOne({ where: { user_id: req.user.user_id } });
      placementWhere.professional_supervisor_id = prof ? prof.prof_supervisor_id : null;
    }
    if (req.user.role === 'ACAD_SUPERVISOR') {
      const acad = await AcadSupervisor.findOne({ where: { user_id: req.user.user_id } });
      placementWhere.academic_supervisor_id = acad ? acad.acad_supervisor_id : null;
    }

    const reports = await WeeklyReport.findAll({
      include: [{
        model: Placement,
        where: placementWhere,
        include: [Student, Organization],
      }],
      order: [['placement_id', 'ASC'], ['week_number', 'ASC']],
    });

    return res.status(200).json({ error: false, data: reports });
  } catch (err) {
    console.error('[tracking.controller] getReports:', err);
    return res.status(500).json({ error: true, message: 'Failed to retrieve reports.', code: 'SERVER_ERROR' });
  }
};

const verifyFieldReport = async (req, res) => {
  try {
    const report = await WeeklyReport.findByPk(req.params.id, {
      include: [Placement],
    });
    if (!report) return res.status(404).json({ error: true, message: 'Report not found.', code: 'RESOURCE_NOT_FOUND' });

    if (isPlacementFrozen(report.Placement.lifecycle_state)) {
      return res.status(400).json({ error: true, message: 'Cannot verify reports on a completed/terminated placement.', code: 'PLACEMENT_FROZEN' });
    }

    const prof = await ProfSupervisor.findOne({ where: { user_id: req.user.user_id } });
    if (!prof || report.Placement.professional_supervisor_id !== prof.prof_supervisor_id) {
      return res.status(403).json({
        error: true,
        message: 'Only the professional supervisor explicitly assigned to this placement can validate reports.',
        code: 'AUTH_SUPERVISOR_MISMATCH',
      });
    }

    await report.update({
      professional_validated: true,
      professional_validation_timestamp: new Date(),
    });

    return res.status(200).json({ error: false, message: 'Report validated by professional supervisor successfully.', data: report });
  } catch (err) {
    console.error('[tracking.controller] verifyFieldReport:', err);
    return res.status(500).json({ error: true, message: 'Failed to verify report.', code: 'SERVER_ERROR' });
  }
};

const acknowledgeFacultyReport = async (req, res) => {
  try {
    const report = await WeeklyReport.findByPk(req.params.id, {
      include: [Placement],
    });
    if (!report) return res.status(404).json({ error: true, message: 'Report not found.', code: 'RESOURCE_NOT_FOUND' });

    if (isPlacementFrozen(report.Placement.lifecycle_state)) {
      return res.status(400).json({ error: true, message: 'Cannot acknowledge reports on a completed/terminated placement.', code: 'PLACEMENT_FROZEN' });
    }

    const acad = await AcadSupervisor.findOne({ where: { user_id: req.user.user_id } });
    if (!acad || report.Placement.academic_supervisor_id !== acad.acad_supervisor_id) {
      return res.status(403).json({
        error: true,
        message: 'Only the academic supervisor explicitly assigned to this placement can acknowledge reports.',
        code: 'AUTH_SUPERVISOR_MISMATCH',
      });
    }

    if (!report.professional_validated) {
      return res.status(403).json({
        error: true,
        message: 'Professional supervisor must sign off first.',
        code: 'PROFESSIONAL_VALIDATION_REQUIRED',
      });
    }

    await report.update({
      academic_acknowledged: true,
      academic_acknowledgement_timestamp: new Date(),
    });

    return res.status(200).json({ error: false, message: 'Report officially acknowledged on platform successfully.', data: report });
  } catch (err) {
    console.error('[tracking.controller] acknowledgeFacultyReport:', err);
    return res.status(500).json({ error: true, message: 'Failed to acknowledge report.', code: 'SERVER_ERROR' });
  }
};

const submitFinalEvaluation = async (req, res) => {
  try {
    const { placement_id, performance_grade, qualitative_feedback } = req.body;
    const placement = await Placement.findByPk(placement_id);
    if (!placement) return res.status(404).json({ error: true, message: 'Placement not found.', code: 'RESOURCE_NOT_FOUND' });

    if (isPlacementFrozen(placement.lifecycle_state)) {
      return res.status(400).json({ error: true, message: 'Cannot submit evaluation for a completed/terminated placement.', code: 'PLACEMENT_FROZEN' });
    }

    const prof = await ProfSupervisor.findOne({ where: { user_id: req.user.user_id } });
    if (!prof || placement.professional_supervisor_id !== prof.prof_supervisor_id) {
      return res.status(403).json({
        error: true,
        message: 'Only the professional supervisor explicitly assigned to this placement can submit the final evaluation.',
        code: 'AUTH_SUPERVISOR_MISMATCH',
      });
    }

    if (placement.lifecycle_state !== 'ACTIVE') {
      return res.status(400).json({ error: true, message: 'Final evaluations can only be submitted for ACTIVE placements.', code: 'PLACEMENT_NOT_ACTIVE' });
    }

    const grade = parseFloat(performance_grade);
    if (isNaN(grade) || grade < 0 || grade > 20) {
      return res.status(400).json({ error: true, message: 'Performance grade must be a numeric value between 0.00 and 20.00.', code: 'INVALID_GRADE_VALUE' });
    }

    const existing = await FinalEvaluation.findOne({ where: { placement_id } });
    if (existing) {
      return res.status(409).json({ error: true, message: 'A final evaluation already exists for this placement.', code: 'DUPLICATE_EVALUATION' });
    }

    const evaluation = await FinalEvaluation.create({
      placement_id,
      performance_grade: grade,
      qualitative_feedback,
      submitted_at: new Date(),
    });

    await logAudit(req, 'SUPERVISOR_EVALUATION', { placement_id, performance_grade: grade });

    return res.status(201).json({ error: false, message: 'Final evaluation submitted successfully.', data: evaluation });
  } catch (err) {
    console.error('[tracking.controller] submitFinalEvaluation:', err);
    return res.status(500).json({ error: true, message: 'Failed to submit final evaluation.', code: 'SERVER_ERROR' });
  }
};

const getAdminSummary = async (req, res) => {
  try {
    const placements = await Placement.findAll({
      include: [
        Student,
        Organization,
        { model: AcadSupervisor, as: 'AcademicSupervisor' },
        { model: ProfSupervisor, as: 'ProfessionalSupervisor' },
        WeeklyReport,
        FinalEvaluation
      ]
    });

    const records = placements.map(p => {
      const reports = p.WeeklyReports || [];
      const fe = p.FinalEvaluation;
      return {
        placement_id: p.placement_id,
        lifecycle_state: p.lifecycle_state,
        start_date: p.start_date,
        end_date: p.end_date,
        department: p.Student?.department || 'N/A',
        academic_option: p.Student?.academic_option || 'N/A',
        corporate_name: p.Organization?.corporate_name || 'N/A',
        industry_sector: p.Organization?.industry_sector || 'N/A',
        acad_faculty_id: p.AcademicSupervisor?.faculty_id || 'N/A',
        prof_supervisor_name: p.ProfessionalSupervisor?.full_name || 'N/A',
        performance_grade: fe ? fe.performance_grade : null,
        qualitative_feedback: fe ? fe.qualitative_feedback : null,
        total_reports: reports.length,
        validated_reports: reports.filter(r => r.professional_validated).length,
        acknowledged_reports: reports.filter(r => r.academic_acknowledged).length,
        total_hours_worked: reports.reduce((sum, r) => sum + (r.hours_worked || 0), 0)
      };
    });

    const grades = records.filter(r => r.performance_grade !== null).map(r => parseFloat(r.performance_grade));

    const aggregate = {
      total_placements: records.length,
      active: records.filter((r) => r.lifecycle_state === 'ACTIVE').length,
      completed: records.filter((r) => r.lifecycle_state === 'COMPLETED').length,
      pending_approval: records.filter((r) => r.lifecycle_state === 'PENDING_APPROVAL').length,
      terminated: records.filter((r) => r.lifecycle_state === 'TERMINATED').length,
      average_grade: grades.length > 0 ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(2) : null,
      records: records,
    };

    return res.status(200).json({ error: false, data: aggregate });
  } catch (err) {
    console.error('[tracking.controller] getAdminSummary:', err);
    return res.status(500).json({ error: true, message: 'Failed to generate admin summary.', code: 'SERVER_ERROR' });
  }
};

module.exports = {
  submitWeeklyReport,
  getReports,
  verifyFieldReport,
  acknowledgeFacultyReport,
  submitFinalEvaluation,
  getAdminSummary,
};

