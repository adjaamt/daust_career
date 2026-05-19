const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/db');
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
  Placement
} = require('../models');

const seed = async () => {
  try {
    console.log('🌱  Starting database seeding process...');

    // Force sync database to clear old schemas and start completely fresh
    await sequelize.sync({ force: true });
    console.log('🧹  Database tables wiped and recreated.');

    const defaultPassword = 'Default@123';
    const passwordHash = await bcrypt.hash(defaultPassword, 12);

    // ==========================================
    // 1. SEED CAREER SERVICES STAFF
    // ==========================================
    const careerUser = await User.create({
      email: 'careerservices@daust.org',
      password_hash: passwordHash,
      role: 'CAREER_STAFF',
      is_active: true,
      is_verified: true
    });
    await CareerStaff.create({
      user_id: careerUser.user_id,
      full_name: 'Dr. Marie Sall (Career Services)',
      faculty_id: 'CS-DIR-001',
      division: 'DAUST Career Services & Internship Center'
    });
    console.log('✅  Seeded Career Staff: careerservices@daust.org');

    // ==========================================
    // 2. SEED ACADEMIC SUPERVISORS (PROFESSORS)
    // ==========================================
    const prof1User = await User.create({
      email: 'mkagni@daust.org',
      password_hash: passwordHash,
      role: 'ACAD_SUPERVISOR',
      is_active: true,
      is_verified: true
    });
    await AcadSupervisor.create({
      user_id: prof1User.user_id,
      full_name: 'Prof. Kagni (CS)',
      faculty_id: 'FAC-MKAGNI-CS',
      division: 'Computer Science & Engineering Division'
    });

    const prof2User = await User.create({
      email: 'mfall@daust.org',
      password_hash: passwordHash,
      role: 'ACAD_SUPERVISOR',
      is_active: true,
      is_verified: true
    });
    await AcadSupervisor.create({
      user_id: prof2User.user_id,
      full_name: 'Prof. Fall (EE)',
      faculty_id: 'FAC-MFALL-EE',
      division: 'Electrical & Mechanical Engineering Division'
    });
    console.log('✅  Seeded Academic Supervisors: mkagni@daust.org, mfall@daust.org');

    // ==========================================
    // 3. SEED STUDENTS
    // ==========================================
    const student1User = await User.create({
      email: 'mariama@mydaust.org',
      password_hash: passwordHash,
      role: 'STUDENT',
      is_active: true,
      is_verified: true
    });
    const s1 = await Student.create({
      user_id: student1User.user_id,
      full_name: 'Mariama Diallo',
      department: 'Computer Science Engineering',
      academic_option: 'Software Engineering',
      skills_inventory: ['React', 'Node.js', 'Express', 'MySQL', 'UI/UX Design'],
      cv_url: 'https://daust-student-cvs.s3.amazonaws.com/mariama_diallo_cv.pdf'
    });

    const student2User = await User.create({
      email: 'ibrahim@mydaust.org',
      password_hash: passwordHash,
      role: 'STUDENT',
      is_active: true,
      is_verified: true
    });
    await Student.create({
      user_id: student2User.user_id,
      full_name: 'Ibrahim Ndiaye',
      department: 'Electrical Engineering',
      academic_option: 'Renewable Energy Systems',
      skills_inventory: ['MATLAB', 'Power Systems', 'Circuit Design', 'Arduino', 'Python'],
      cv_url: 'https://daust-student-cvs.s3.amazonaws.com/ibrahim_ndiaye_cv.pdf'
    });
    console.log('✅  Seeded Students: mariama@mydaust.org, ibrahim@mydaust.org');

    // ==========================================
    // 4. SEED ORGANIZATIONS AND REPS
    // ==========================================
    const org1 = await Organization.create({
      corporate_name: 'TechVision Solutions',
      industry_sector: 'Technology & Software Consulting',
      registration_number: 'REG-TECHVISION-2026',
      corporate_address: 'Almadies Business District, Dakar, Senegal'
    });
    const rep1User = await User.create({
      email: 'orgrep@techvision.com',
      password_hash: passwordHash,
      role: 'ORG_REP',
      is_active: true,
      is_verified: true
    });
    await OrgRep.create({
      user_id: rep1User.user_id,
      organization_id: org1.organization_id,
      full_name: 'Abdoulaye Diallo',
      job_title: 'Talent Acquisition Manager',
      contact_phone: '+221 77 123 45 67',
      corporate_email: 'orgrep@techvision.com',
      department: 'Human Resources'
    });

    const org2 = await Organization.create({
      corporate_name: 'Mosaan Health Tech',
      industry_sector: 'Healthcare Analytics',
      registration_number: 'REG-MOSAANHEALTH-2026',
      corporate_address: 'Fann Residence, Dakar, Senegal'
    });
    const rep2User = await User.create({
      email: 'hr@mosaanhealth.org',
      password_hash: passwordHash,
      role: 'ORG_REP',
      is_active: true,
      is_verified: true
    });
    await OrgRep.create({
      user_id: rep2User.user_id,
      organization_id: org2.organization_id,
      full_name: 'Alyssa Sow',
      job_title: 'Chief HR Officer',
      contact_phone: '+221 78 987 65 43',
      corporate_email: 'hr@mosaanhealth.org',
      department: 'People Operations'
    });
    console.log('✅  Seeded Corporate Organizations & Reps');

    // ==========================================
    // 5. SEED OPPORTUNITIES (JOB POSTINGS)
    // ==========================================
    const op1 = await Opportunity.create({
      organization_id: org1.organization_id,
      job_title: 'Software Engineering Intern (MERN Stack)',
      description: 'We are seeking an enthusiastic Computer Science student to join our engineering team. You will work on real projects using React, NodeJS, and Tailwind CSS. The ideal candidate has knowledge of relational databases and is comfortable collaborating in a fast-paced environment.',
      available_slots: 2,
      status: 'ACTIVE'
    });

    await Opportunity.create({
      organization_id: org1.organization_id,
      job_title: 'IoT & Firmware Development Intern',
      description: 'Exciting internship role focusing on programming microcontrollers (Arduino/ESP32) and integrating sensor networks with cloud architectures. Great fit for Electrical Engineering or Computer Science students interested in embedded hardware.',
      available_slots: 1,
      status: 'ACTIVE'
    });

    const op3 = await Opportunity.create({
      organization_id: org2.organization_id,
      job_title: 'Data Science & Healthcare Intern',
      description: 'Analyze clinical health data pipelines. Help optimize patient-provider matching algorithms using Python and pandas. Great opportunity to learn about digital health systems in West Africa.',
      available_slots: 1,
      status: 'ACTIVE'
    });
    console.log('✅  Seeded Internship Openings');

    // ==========================================
    // 6. SEED PRE-EXISTING APPLICATIONS FOR DEMONSTRATION
    // ==========================================
    // Student Mariama has a pending application on MERN Stack role
    await Application.create({
      student_id: s1.student_id,
      opportunity_id: op1.opportunity_id,
      status: 'PENDING',
      submission_timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
    });

    // Student Mariama also has a pending application on Mosaan Health Data role
    await Application.create({
      student_id: s1.student_id,
      opportunity_id: op3.opportunity_id,
      status: 'PENDING',
      submission_timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // 1 day ago
    });

    console.log('✅  Database seeding completed successfully!');
    console.log('⭐️  Ready to log in:');
    console.log('    - Career Staff: careerservices@daust.org / Default@123');
    console.log('    - Academic Prof: mkagni@daust.org / Default@123');
    console.log('    - Student candidate: mariama@mydaust.org / Default@123');
    console.log('    - TechVision Rep: orgrep@techvision.com / Default@123');
    console.log('    - Mosaan Health Rep: hr@mosaanhealth.org / Default@123');
    console.log('=============================================================');

    process.exit(0);
  } catch (error) {
    console.error('❌  Error seeding database:', error);
    process.exit(1);
  }
};

seed();
