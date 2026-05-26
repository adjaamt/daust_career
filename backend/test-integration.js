const bcrypt = require('bcryptjs');
const { sequelize } = require('./config/db');
const {
  User,
  Student,
  Organization,
  OrgRep,
  ProfSupervisor,
  AcadSupervisor,
  CareerStaff,
  Opportunity,
  Application,
  Placement,
  WeeklyReport
} = require('./models');

// Import controllers
const { reviewPlacement, acknowledgeFacultyReport, verifyFieldReport } = require('./controllers/placement.controller');
const { submitWeeklyReport } = require('./controllers/tracking.controller');

// Helper to mock Express req and res
const mockReqRes = (body = {}, params = {}, query = {}, user = {}) => {
  const req = {
    body,
    params,
    query,
    user
  };
  
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    setHeader(name, val) {
      this.headers[name] = val;
      return this;
    }
  };

  return { req, res };
};

// Global seeding function for tests
const setupTestDb = async () => {
  await sequelize.sync({ force: true });
  const defaultPassword = 'Default@123';
  const passwordHash = await bcrypt.hash(defaultPassword, 12);

  // Seed Career Staff
  const csUser = await User.create({
    email: 'cs@daust.org',
    password_hash: passwordHash,
    role: 'CAREER_STAFF'
  });
  const csProfile = await CareerStaff.create({
    user_id: csUser.user_id,
    full_name: 'Dr. Marie Sall',
    faculty_id: 'CS-DIR-001',
    division: 'DAUST Career Office'
  });

  // Seed Academic Supervisor
  const acadUser = await User.create({
    email: 'mkagni@daust.org',
    password_hash: passwordHash,
    role: 'ACAD_SUPERVISOR'
  });
  const acadProfile = await AcadSupervisor.create({
    user_id: acadUser.user_id,
    full_name: 'Prof. Kagni',
    faculty_id: 'FAC-MKAGNI-CS',
    division: 'Computer Science Engineering'
  });

  // Seed Professional Supervisor
  const profUser = await User.create({
    email: 'supervisor@techvision.com',
    password_hash: passwordHash,
    role: 'PROF_SUPERVISOR'
  });
  const profProfile = await ProfSupervisor.create({
    user_id: profUser.user_id,
    full_name: 'Abdoulaye Diallo',
    corporate_email: 'supervisor@techvision.com',
    department: 'Engineering'
  });

  // Seed Student
  const studentUser = await User.create({
    email: 'student@mydaust.org',
    password_hash: passwordHash,
    role: 'STUDENT'
  });
  const studentProfile = await Student.create({
    user_id: studentUser.user_id,
    full_name: 'Mariama Diallo',
    department: 'Computer Science Engineering',
    academic_option: 'Software Engineering'
  });

  // Seed Organization
  const org = await Organization.create({
    corporate_name: 'TechVision Solutions',
    industry_sector: 'Technology',
    registration_number: 'REG-TECHVISION-2026'
  });

  return {
    csUser, csProfile,
    acadUser, acadProfile,
    profUser, profProfile,
    studentUser, studentProfile,
    org
  };
};

const runTests = async () => {
  let passed = 0;
  let failed = 0;

  const assert = (condition, message) => {
    if (condition) {
      console.log(`  ✅ [PASS] ${message}`);
      passed++;
    } else {
      console.log(`  ❌ [FAIL] ${message}`);
      failed++;
    }
  };

  console.log('===============================================================');
  console.log('🧪  DAUST CAREER PORTAL - INTEGRATION TEST RUNNER');
  console.log('===============================================================\n');

  try {
    // -------------------------------------------------------------
    // ST-001: Duplicate Active Placement Blockage
    // -------------------------------------------------------------
    console.log('--- TEST SUITE 1: Exclusivity & Concurrency Validation ---');
    let db = await setupTestDb();
    
    // Create first placement and set to ACTIVE
    const placement1 = await Placement.create({
      student_id: db.studentProfile.student_id,
      organization_id: db.org.organization_id,
      academic_supervisor_id: db.acadProfile.acad_supervisor_id,
      professional_supervisor_id: db.profProfile.prof_supervisor_id,
      lifecycle_state: 'ACTIVE'
    });

    // Create a second matches placement in PENDING_APPROVAL
    const placement2 = await Placement.create({
      student_id: db.studentProfile.student_id,
      organization_id: db.org.organization_id,
      academic_supervisor_id: db.acadProfile.acad_supervisor_id,
      professional_supervisor_id: db.profProfile.prof_supervisor_id,
      lifecycle_state: 'PENDING_APPROVAL'
    });

    // Attempt to transition placement2 to ACTIVE via controller
    const { req: req1, res: res1 } = mockReqRes(
      { status: 'ACTIVE' },
      { id: placement2.placement_id },
      {},
      db.csUser
    );
    await reviewPlacement(req1, res1);

    assert(
      res1.statusCode === 409 && res1.body.error === true && res1.body.code === 'DUPLICATE_ACTIVE_PLACEMENT',
      'ST-001: Express controller blocks duplicate active placement activation (Expected 409 Conflict).'
    );

    // Verify Relational Database-Tier Hard Constraint Enforcement
    try {
      await Placement.create({
        student_id: db.studentProfile.student_id,
        organization_id: db.org.organization_id,
        lifecycle_state: 'ACTIVE'
      });
      assert(false, 'ST-001: Relational Hard Constraint failed. SQLite did not throw a UniqueConstraintError on active_student_lock.');
    } catch (err) {
      assert(
        err.name === 'SequelizeUniqueConstraintError',
        'ST-001: Relational database unique index index_unique_active_student correctly blocks duplicate active insertions.'
      );
    }
    console.log('');

    // -------------------------------------------------------------
    // ST-002: Historical Placements Coexistence
    // -------------------------------------------------------------
    console.log('--- TEST SUITE 2: Historical Placements Coexistence ---');
    db = await setupTestDb();

    // Create completed placement
    await Placement.create({
      student_id: db.studentProfile.student_id,
      organization_id: db.org.organization_id,
      lifecycle_state: 'COMPLETED'
    });

    // Create terminated placement
    await Placement.create({
      student_id: db.studentProfile.student_id,
      organization_id: db.org.organization_id,
      lifecycle_state: 'TERMINATED'
    });

    // Create a new match in PENDING_APPROVAL and transition to ACTIVE
    const newActivePlacement = await Placement.create({
      student_id: db.studentProfile.student_id,
      organization_id: db.org.organization_id,
      academic_supervisor_id: db.acadProfile.acad_supervisor_id,
      professional_supervisor_id: db.profProfile.prof_supervisor_id,
      lifecycle_state: 'PENDING_APPROVAL'
    });

    const { req: req2, res: res2 } = mockReqRes(
      { status: 'ACTIVE' },
      { id: newActivePlacement.placement_id },
      {},
      db.csUser
    );
    await reviewPlacement(req2, res2);

    assert(
      res2.statusCode === 200 && res2.body.data.lifecycle_state === 'ACTIVE',
      'ST-002: Historical Completed & Terminated placements peacefully coexist with a new Active placement contract.'
    );
    console.log('');

    // -------------------------------------------------------------
    // ST-003: Active Logging Constraint
    // -------------------------------------------------------------
    console.log('--- TEST SUITE 3: Active Logging Constraint ---');
    db = await setupTestDb();

    // Placement in PENDING_APPROVAL
    const pendingPlacement = await Placement.create({
      student_id: db.studentProfile.student_id,
      organization_id: db.org.organization_id,
      lifecycle_state: 'PENDING_APPROVAL'
    });

    // Submit report against pending placement
    const { req: req3_pending, res: res3_pending } = mockReqRes(
      { placement_id: pendingPlacement.placement_id, week_number: 1, log_summary: 'Pending week logs', hours_worked: 15 },
      {},
      {},
      db.studentUser
    );
    await submitWeeklyReport(req3_pending, res3_pending);

    assert(
      res3_pending.statusCode === 400 && res3_pending.body.code === 'PLACEMENT_NOT_ACTIVE',
      'ST-003: Submitting weekly logs against a PENDING_APPROVAL placement is blocked by Active Logging Constraint.'
    );

    // Placement in COMPLETED
    const completedPlacement = await Placement.create({
      student_id: db.studentProfile.student_id,
      organization_id: db.org.organization_id,
      lifecycle_state: 'COMPLETED'
    });

    // Submit report against completed placement
    const { req: req3_completed, res: res3_completed } = mockReqRes(
      { placement_id: completedPlacement.placement_id, week_number: 1, log_summary: 'Completed week logs', hours_worked: 15 },
      {},
      {},
      db.studentUser
    );
    await submitWeeklyReport(req3_completed, res3_completed);

    assert(
      res3_completed.statusCode === 400 && res3_completed.body.code === 'PLACEMENT_FROZEN',
      'ST-003: Submitting weekly logs against a COMPLETED placement is blocked by Frozen Placement Guard.'
    );
    console.log('');

    // -------------------------------------------------------------
    // ST-004: Out-of-Order Supervision Block
    // -------------------------------------------------------------
    console.log('--- TEST SUITE 4: Out-of-Order Supervision Block ---');
    db = await setupTestDb();

    const activePlacement = await Placement.create({
      student_id: db.studentProfile.student_id,
      organization_id: db.org.organization_id,
      academic_supervisor_id: db.acadProfile.acad_supervisor_id,
      professional_supervisor_id: db.profProfile.prof_supervisor_id,
      lifecycle_state: 'ACTIVE'
    });

    // Submit report
    const { req: req4_submit, res: res4_submit } = mockReqRes(
      { placement_id: activePlacement.placement_id, week_number: 1, log_summary: 'Valid active logs', hours_worked: 20 },
      {},
      {},
      db.studentUser
    );
    await submitWeeklyReport(req4_submit, res4_submit);
    const report = res4_submit.body.data;

    // Academic supervisor tries to sign off BEFORE professional supervisor
    const { req: req4_acad, res: res4_acad } = mockReqRes(
      {},
      { id: report.report_id },
      {},
      db.acadUser
    );
    // Bind verifyFieldReport and acknowledgeFacultyReport directly
    const trackingController = require('./controllers/tracking.controller');
    await trackingController.acknowledgeFacultyReport(req4_acad, res4_acad);

    assert(
      res4_acad.statusCode === 403 && res4_acad.body.code === 'PROFESSIONAL_VALIDATION_REQUIRED',
      'ST-004: Academic Supervisor is blocked from acknowledging logs before Professional Supervisor validates.'
    );

    // Professional supervisor signs off
    const { req: req4_prof, res: res4_prof } = mockReqRes(
      {},
      { id: report.report_id },
      {},
      db.profUser
    );
    await trackingController.verifyFieldReport(req4_prof, res4_prof);
    assert(
      res4_prof.statusCode === 200 && res4_prof.body.data.professional_validated === true,
      'ST-004: Professional Supervisor validates field reports successfully.'
    );

    // Academic supervisor tries again
    const { req: req4_acad_again, res: res4_acad_again } = mockReqRes(
      {},
      { id: report.report_id },
      {},
      db.acadUser
    );
    await trackingController.acknowledgeFacultyReport(req4_acad_again, res4_acad_again);
    assert(
      res4_acad_again.statusCode === 200 && res4_acad_again.body.data.academic_acknowledged === true,
      'ST-004: Academic Supervisor acknowledges logs successfully after professional validation is completed.'
    );

    console.log('');
    console.log('===============================================================');
    console.log(`🏆  INTEGRATION TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('===============================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('❌  Unexpected error running tests:', err);
    process.exit(1);
  }
};

runTests();
