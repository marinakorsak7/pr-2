const {
  addStudent,
  removeStudent,
  getStudentById,
  getStudentsByGroup,
  getAllStudents,
  calculateAverageAge
} = require('./storage/studentsRepository.js');

const { saveToJSON, loadJSON } = require('./storage/jsonStorage.js');
const Logger = require('./logger/Logger.js');
const BackupService = require('./backup/BackupService.js');
const BackupReporter = require('./backup/BackupReporter.js');
const appEvents = require('./events/AppEvents.js');

const isVerbose = process.argv.includes('--verbose');
const isQuiet = process.argv.includes('--quiet');
const isReportMode = process.argv.includes('--report-backups');

const logger = new Logger(isVerbose, isQuiet);

// ====================

appEvents.on('student:added', (student) => {
  logger.log('Event student:added', student);
});

appEvents.on('student:removed', (student) => {
  logger.log('Event student:removed', student);
});

appEvents.on('student:removed:notFound', (id) => {
  logger.log('Event student:removed:notFound, id =', id);
});

appEvents.on('student:requested', (student, id) => {
  logger.log('Event student:requested, id = ' + id, student);
});

appEvents.on('students:all', (students) => {
  logger.log('Event students:all, count =', students.length);
});

appEvents.on('students:byGroup', (students, group) => {
  logger.log(
    'Event students:byGroup, group = ' + group + ', count =',
    students.length
  );
});

appEvents.on('students:averageAge', (avg) => {
  logger.log('Event students:averageAge =', avg);
});

// ========== backup ==========

appEvents.on('backup:success', (filePath) => {
  logger.log('Event backup:success, file =', filePath);
});

appEvents.on('backup:error', (error) => {
  if (typeof logger.error === 'function') {
    logger.error('Event backup:error', error);
  } else {
    logger.log('Event backup:error', error);
  }
});

// ====================

async function main() {
  try {
    // BackupReporter
    if (isReportMode) {
      const reporter = new BackupReporter(logger);
      await reporter.generateReport();
      return;
    }

    // 
    await saveToJSON(getAllStudents());
    logger.log('Students saved to JSON file');

    const loadedStudents = await loadJSON();
    logger.log('Loaded students:', loadedStudents);

    logger.log('All students:', getAllStudents());
    logger.log('Find by ID:', getStudentById('2'));
    logger.log('Find by group:', getStudentsByGroup(2));
    logger.log('Average age:', calculateAverageAge());

    const backupIntervalMs = 10000; // every 10 sec
    const backupService = new BackupService(
      getAllStudents,
      logger,
      backupIntervalMs
    );

    await backupService.start();

    process.on('SIGINT', () => {
      backupService.stop();
      process.exit(0);
    });
  } catch (error) {
    if (typeof logger.error === 'function') {
      logger.error('Error during async operations:', error);
    } else {
      logger.log('Error during async operations:', error);
    }
  }
}

main();