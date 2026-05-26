const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

// ==========================================
// 1. IDENTITY & ACCOUNT LAYER
// ==========================================
const User = sequelize.define('User', {
  user_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
    validate: { isEmail: true }
  },
  password_hash: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM('STUDENT', 'ORG_REP', 'PROF_SUPERVISOR', 'CAREER_STAFF', 'ACAD_SUPERVISOR'),
    allowNull: false,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  is_verified: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  verification_token: {
    type: DataTypes.STRING(255),
    allowNull: true,
  }
}, {
  tableName: 'user_accounts',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

// ==========================================
// 2. PROFILE & ACTOR LAYER
// ==========================================

const Student = sequelize.define('Student', {
  student_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  full_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: 'Student Candidate'
  },
  department: {
    type: DataTypes.STRING(255),
    allowNull: false,
    defaultValue: 'Computer Science Engineering' // CS Engineering, Mechanical Engineering, Electrical Engineering
  },
  academic_option: {
    type: DataTypes.STRING(255),
    allowNull: false,
    defaultValue: 'Software Engineering'
  },
  skills_inventory: {
    type: DataTypes.TEXT, // Stored as JSON string
    allowNull: true,
    defaultValue: '[]',
    get() {
      const rawValue = this.getDataValue('skills_inventory');
      try {
        return rawValue ? JSON.parse(rawValue) : [];
      } catch (e) {
        return [];
      }
    },
    set(val) {
      this.setDataValue('skills_inventory', JSON.stringify(val || []));
    }
  },
  cv_url: {
    type: DataTypes.STRING(1000),
    allowNull: true,
    defaultValue: ''
  }
}, {
  tableName: 'students',
  timestamps: false
});

const Organization = sequelize.define('Organization', {
  organization_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  corporate_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  industry_sector: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: 'Technology'
  },
  registration_number: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true
  },
  corporate_address: {
    type: DataTypes.STRING(500),
    allowNull: true,
    defaultValue: 'N/A'
  }
}, {
  tableName: 'organizations',
  timestamps: false
});

const OrgRep = sequelize.define('OrgRep', {
  rep_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  full_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    defaultValue: 'Representative'
  },
  job_title: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: 'HR Recruiter'
  },
  contact_phone: {
    type: DataTypes.STRING(50),
    allowNull: true,
    defaultValue: 'N/A'
  },
  corporate_email: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  department: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: 'Human Resources'
  }
}, {
  tableName: 'organization_representatives',
  timestamps: false
});

const ProfSupervisor = sequelize.define('ProfSupervisor', {
  prof_supervisor_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  full_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    defaultValue: 'Professional Supervisor'
  },
  corporate_email: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  department: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: 'Engineering'
  },
  technical_team: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: 'Core Team'
  },
  field_position: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: 'Field Supervisor'
  },
  invitation_token: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  is_invited: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'professional_supervisors',
  timestamps: false
});

const AcadSupervisor = sequelize.define('AcadSupervisor', {
  acad_supervisor_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  full_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    defaultValue: 'Professor Faculty'
  },
  faculty_id: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  division: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: 'General Computer Science'
  }
}, {
  tableName: 'academic_supervisors',
  timestamps: false
});

const CareerStaff = sequelize.define('CareerStaff', {
  staff_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  full_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    defaultValue: 'Career Service Director'
  },
  faculty_id: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  division: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: 'Career Services & Internship Office'
  }
}, {
  tableName: 'career_service_staff',
  timestamps: false
});

// ==========================================
// 3. OPPORTUNITY & BIDDING LAYER
// ==========================================

const Opportunity = sequelize.define('Opportunity', {
  opportunity_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  job_title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  available_slots: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    validate: { min: 0 }
  },
  status: {
    type: DataTypes.ENUM('ACTIVE', 'CLOSED'),
    defaultValue: 'ACTIVE'
  },
  duration_months: {
    type: DataTypes.INTEGER,
    defaultValue: 3,
    allowNull: false
  },
  tech_requirements: {
    type: DataTypes.STRING(1000),
    defaultValue: '',
    allowNull: true
  }
}, {
  tableName: 'internship_opportunities',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

const Application = sequelize.define('Application', {
  application_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  submission_timestamp: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  status: {
    type: DataTypes.ENUM('PENDING', 'RETRACTED', 'OFFERED', 'ACCEPTED', 'DECLINED', 'REJECTED'),
    defaultValue: 'PENDING',
    allowNull: false
  }
}, {
  tableName: 'applications',
  timestamps: false
});

// ==========================================
// 4. PLACEMENT & TRACKING LAYER
// ==========================================

const Placement = sequelize.define('Placement', {
  placement_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  start_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  end_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  lifecycle_state: {
    type: DataTypes.ENUM('PENDING_APPROVAL', 'ACTIVE', 'REVISION_REQUIRED', 'COMPLETED', 'TERMINATED'),
    defaultValue: 'PENDING_APPROVAL',
    allowNull: false
  },
  active_student_lock: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  academic_grade: {
    type: DataTypes.STRING(10),
    allowNull: true
  },
  comments: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'placements',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    {
      unique: true,
      fields: ['active_student_lock'],
      name: 'unique_active_student'
    }
  ]
});

Placement.beforeValidate((placement) => {
  if (placement.lifecycle_state === 'ACTIVE') {
    placement.active_student_lock = String(placement.student_id);
  } else {
    placement.active_student_lock = null;
  }
});

const WeeklyReport = sequelize.define('WeeklyReport', {
  report_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  week_number: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  log_summary: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  hours_worked: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    allowNull: false
  },
  submitted_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  professional_validated: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  professional_validation_timestamp: {
    type: DataTypes.DATE,
    allowNull: true
  },
  academic_acknowledged: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  academic_acknowledgement_timestamp: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'weekly_reports',
  timestamps: false
});

const FinalEvaluation = sequelize.define('FinalEvaluation', {
  evaluation_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  performance_grade: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: { min: 0.0, max: 20.0 }
  },
  qualitative_feedback: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  submitted_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'final_evaluations',
  timestamps: false
});

const AuditLog = sequelize.define('AuditLog', {
  log_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  action: {
    type: DataTypes.STRING(255), // e.g. 'PLACEMENT_STATE_MUTATION', 'COORDINATOR_REVIEW', 'SUPERVISOR_EVALUATION'
    allowNull: false,
  },
  details: {
    type: DataTypes.TEXT, // Serialized JSON detailing previous/new states or comments
    allowNull: false,
    get() {
      const val = this.getDataValue('details');
      try { return val ? JSON.parse(val) : {}; } catch (e) { return {}; }
    },
    set(val) {
      this.setDataValue('details', JSON.stringify(val || {}));
    }
  },
  performed_by: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  performed_by_email: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  timestamp: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    allowNull: false,
  }
}, {
  tableName: 'audit_logs',
  timestamps: false
});

// ==========================================
// 5. DEFINE ASSOCIATIONS & FOREIGN KEYS
// ==========================================

// 1:1 Specializations linked back to centralized User account
Student.belongsTo(User, { foreignKey: 'user_id', onDelete: 'CASCADE' });
User.hasOne(Student, { foreignKey: 'user_id' });

OrgRep.belongsTo(User, { foreignKey: 'user_id', onDelete: 'CASCADE' });
User.hasOne(OrgRep, { foreignKey: 'user_id' });

ProfSupervisor.belongsTo(User, { foreignKey: 'user_id', onDelete: 'CASCADE' });
User.hasOne(ProfSupervisor, { foreignKey: 'user_id' });

AcadSupervisor.belongsTo(User, { foreignKey: 'user_id', onDelete: 'CASCADE' });
User.hasOne(AcadSupervisor, { foreignKey: 'user_id' });

CareerStaff.belongsTo(User, { foreignKey: 'user_id', onDelete: 'CASCADE' });
User.hasOne(CareerStaff, { foreignKey: 'user_id' });

// Organization Employees & Opportunities
OrgRep.belongsTo(Organization, { foreignKey: 'organization_id', onDelete: 'SET NULL' });
Organization.hasMany(OrgRep, { foreignKey: 'organization_id' });

ProfSupervisor.belongsTo(Organization, { foreignKey: 'organization_id', onDelete: 'SET NULL' });
Organization.hasMany(ProfSupervisor, { foreignKey: 'organization_id' });

Opportunity.belongsTo(Organization, { foreignKey: 'organization_id', onDelete: 'CASCADE' });
Organization.hasMany(Opportunity, { foreignKey: 'organization_id' });

// Applications links
Application.belongsTo(Opportunity, { foreignKey: 'opportunity_id', onDelete: 'CASCADE' });
Opportunity.hasMany(Application, { foreignKey: 'opportunity_id' });

Application.belongsTo(Student, { foreignKey: 'student_id', onDelete: 'CASCADE' });
Student.hasMany(Application, { foreignKey: 'student_id' });

// Placement Links
Placement.belongsTo(Student, { foreignKey: 'student_id', onDelete: 'CASCADE' });
Student.hasMany(Placement, { foreignKey: 'student_id' });

Placement.belongsTo(Organization, { foreignKey: 'organization_id', onDelete: 'CASCADE' });
Organization.hasMany(Placement, { foreignKey: 'organization_id' });

Placement.belongsTo(AcadSupervisor, { foreignKey: 'academic_supervisor_id', as: 'AcademicSupervisor', onDelete: 'SET NULL' });
AcadSupervisor.hasMany(Placement, { foreignKey: 'academic_supervisor_id', as: 'Placements' });

Placement.belongsTo(ProfSupervisor, { foreignKey: 'professional_supervisor_id', as: 'ProfessionalSupervisor', onDelete: 'SET NULL' });
ProfSupervisor.hasMany(Placement, { foreignKey: 'professional_supervisor_id', as: 'Placements' });

Placement.belongsTo(CareerStaff, { foreignKey: 'career_staff_id', as: 'CareerStaff', onDelete: 'SET NULL' });
CareerStaff.hasMany(Placement, { foreignKey: 'career_staff_id', as: 'Placements' });

// Composition Relationships (Cascade Destructs)
Placement.hasMany(WeeklyReport, { foreignKey: 'placement_id', onDelete: 'CASCADE' });
WeeklyReport.belongsTo(Placement, { foreignKey: 'placement_id' });

Placement.hasOne(FinalEvaluation, { foreignKey: 'placement_id', onDelete: 'CASCADE' });
FinalEvaluation.belongsTo(Placement, { foreignKey: 'placement_id' });

// Audit Logs associations
AuditLog.belongsTo(User, { foreignKey: 'performed_by', onDelete: 'CASCADE' });
User.hasMany(AuditLog, { foreignKey: 'performed_by' });

// ==========================================
// 6. DB SYNC UTILITY
// ==========================================
const syncDatabase = async (force = false) => {
  await sequelize.sync({ force });
  console.log('✅  Database synchronized successfully.');
};

module.exports = {
  sequelize,
  syncDatabase,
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
  WeeklyReport,
  FinalEvaluation,
  AuditLog
};
