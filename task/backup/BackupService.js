const fs = require('fs').promises;
const path = require('path');

class BackupService {
  constructor(getStudentsFn, logger, intervalMs) {
    this.getStudentsFn = getStudentsFn;
    this.logger = logger;
    this.intervalMs = intervalMs;
    this.intervalId = null;

    this.backupDir = path.join(__dirname, '..', 'backups');

    // I/O
    this.isBackupInProgress = false;
    this.pendingIntervalsCount = 0;
    this.maxPendingIntervals = 3;
  }

  async initBackupDir() {
    try {
      await fs.mkdir(this.backupDir, { recursive: true });
    } catch (error) {
      this.logger.error('Failed to create backups directory:', error);
      throw error;
    }
  }

  //
  async createBackupOnce() {
    const students = this.getStudentsFn();

    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, '-'); 

    const fileName = `students-${timestamp}.backup.json`;
    const filePath = path.join(this.backupDir, fileName);

    const json = JSON.stringify(students, null, 2);

    await fs.writeFile(filePath, json, 'utf-8');

    return filePath;
  }

  // 
  async start() {
    if (this.intervalId) {
      return;
    }

    await this.initBackupDir();

    this.intervalId = setInterval(() => {
      if (this.isBackupInProgress) {
        this.pendingIntervalsCount += 1;

        this.logger.log(
          'Previous backup is still in progress, skipping this interval. Pending count:',
          this.pendingIntervalsCount
        );

        if (this.pendingIntervalsCount >= this.maxPendingIntervals) {
          clearInterval(this.intervalId);
          this.intervalId = null;

          const error = new Error(
            'Backup I/O operation has been pending for 3 intervals in a row'
          );

          this.logger.error('Backup service error:', error);
          throw error;
        }

        return;
      }

      this.pendingIntervalsCount = 0;
      this.isBackupInProgress = true;

      this.createBackupOnce()
        .then((filePath) => {
          this.logger.log('Backup created successfully:', filePath);
        })
        .catch((error) => {
          this.logger.error('Backup failed:', error);
        })
        .finally(() => {
          this.isBackupInProgress = false;
        });
    }, this.intervalMs);

    this.logger.log(
      'Backup service started with interval (ms):',
      this.intervalMs
    );
  }

  stop() {
    if (!this.intervalId) {
      return;
    }

    clearInterval(this.intervalId);
    this.intervalId = null;

    this.logger.log('Backup service stopped');
  }
}

module.exports = BackupService;
