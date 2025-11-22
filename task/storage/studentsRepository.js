// Students repository

const Student = require('../models/Student');
const appEvents = require('../events/AppEvents');

const students = [
  new Student('1', 'John Doe', 20, 2),
  new Student('2', 'Jane Smith', 23, 3),
  new Student('3', 'Mike Johnson', 18, 2),
];

function generateId() {
  // simple incremental ID
  return String(
    students.length > 0
      ? Number(students[students.length - 1].id) + 1
      : 1
  );
}

/**
 * Add new student
 * @param {string} name
 * @param {number} age
 * @param {string|number} group
 */
function addStudent(name, age, group) {
  const newId = generateId();
  const student = new Student(newId, name, age, group);
  students.push(student);

  appEvents.emit('student:added', student);

  return student;
}

/**
 * Remove student by id
 * @param {string|number} id
 */
function removeStudent(id) {
  const idStr = String(id);
  const index = students.findIndex((s) => s.id === idStr);

  if (index === -1) {
    appEvents.emit('student:removed:notFound', idStr);
    return false;
  }

  const [removed] = students.splice(index, 1);

  appEvents.emit('student:removed', removed);

  return true;
}

/**
 * Find student by id
 * @param {string|number} id
 * @returns {Student|null}
 */
function getStudentById(id) {
  const idStr = String(id);
  const student = students.find((s) => s.id === idStr) || null;

  appEvents.emit('student:requested', student, idStr);

  return student;
}

/**
 * Get students by group number
 * @param {string|number} group
 * @returns {Student[]}
 */
function getStudentsByGroup(group) {
  const groupStr = String(group);
  const result = students.filter(
    (s) => String(s.group) === groupStr
  );

  appEvents.emit('students:byGroup', result, groupStr);

  return result;
}

/**
 * Return all students
 * @returns {Student[]}
 */
function getAllStudents() {
  const all = [...students];

  appEvents.emit('students:all', all);

  return all;
}

/**
 * Calculate average age for all students
 * @returns {number}
 */
function calculateAverageAge() {
  if (students.length === 0) {
    appEvents.emit('students:averageAge', null);
    return 0;
  }

  const total = students.reduce((sum, s) => sum + s.age, 0);
  const avg = total / students.length;

  appEvents.emit('students:averageAge', avg);

  return avg;
}

module.exports = {
  students,
  addStudent,
  removeStudent,
  getStudentById,
  getStudentsByGroup,
  getAllStudents,
  calculateAverageAge,
};