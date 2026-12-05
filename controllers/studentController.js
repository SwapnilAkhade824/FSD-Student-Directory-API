const Student = require('../models/Student');

const ALLOWED_FIELDS = ['name', 'dept', 'year', 'email', 'prn'];

/**
 * Picks editable Student fields present on the request body.
 */
function pickStudentFields(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {};
  }

  const picked = {};
  for (const field of ALLOWED_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
      picked[field] = body[field];
    }
  }
  return picked;
}

/**
 * POST /api/students - Create a new student record.
 */
async function createStudent(req, res, next) {
  try {
    const payload = pickStudentFields(req.body);
    const student = await Student.create(payload);

    return res.status(201).json({
      message: 'Student created successfully',
      data: student,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/students - Retrieve all students with optional ?dept= and ?year= filters.
 */
async function getAllStudents(req, res, next) {
  try {
    const filter = {};

    if (req.query.dept !== undefined && String(req.query.dept).trim() !== '') {
      filter.dept = String(req.query.dept).trim().toUpperCase();
    }

    if (req.query.year !== undefined && String(req.query.year).trim() !== '') {
      const parsedYear = Number(req.query.year);
      if (!Number.isInteger(parsedYear) || parsedYear < 1 || parsedYear > 4) {
        return res.status(400).json({
          error: 'Bad Request',
          message: 'Query parameter "year" must be an integer between 1 and 4',
        });
      }
      filter.year = parsedYear;
    }

    const students = await Student.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      count: students.length,
      data: students,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/students/:id - Retrieve a single student by MongoDB _id.
 */
async function getStudentById(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Student not found',
      });
    }

    return res.status(200).json({
      data: student,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/students/:id - Update a student by MongoDB _id with schema validation.
 */
async function updateStudent(req, res, next) {
  try {
    const updateData = pickStudentFields(req.body);

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Provide at least one updatable field (name, dept, year, email, prn)',
      });
    }

    const student = await Student.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!student) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Student not found',
      });
    }

    return res.status(200).json({
      message: 'Student updated successfully',
      data: student,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/students/:id - Delete a student by MongoDB _id.
 */
async function deleteStudent(req, res, next) {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);

    if (!student) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Student not found',
      });
    }

    return res.status(200).json({
      message: 'Student deleted successfully',
      data: student,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
};
