const mongoose = require('mongoose');

const ALLOWED_DEPARTMENTS = ['CSE', 'IT', 'AIDS', 'AIML', 'ENTC', 'MECH'];

/**
 * Converts empty strings or null values to undefined so sparse unique indexes
 * do not collide when optional unique fields are omitted or left blank.
 */
function emptyToUndefined(value) {
  if (value === '' || value === null) {
    return undefined;
  }
  return value;
}

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    dept: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      uppercase: true,
      enum: {
        values: ALLOWED_DEPARTMENTS,
        message: 'Department must be one of: CSE, IT, AIDS, AIML, ENTC, MECH',
      },
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1, 'Year must be between 1 and 4'],
      max: [4, 'Year must be between 1 and 4'],
      validate: {
        validator: Number.isInteger,
        message: 'Year must be an integer between 1 and 4',
      },
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      set: emptyToUndefined,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    prn: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
      set: emptyToUndefined,
      minlength: [4, 'PRN must be at least 4 characters long'],
      maxlength: [20, 'PRN cannot exceed 20 characters'],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Student = mongoose.model('Student', studentSchema);

module.exports = Student;
module.exports.ALLOWED_DEPARTMENTS = ALLOWED_DEPARTMENTS;
