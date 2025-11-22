const fs = require('fs').promises;
const path = require('path');

class BackupReporter {
  constructor(logger) {
    this.logger = logger;
    this.backupDir = path.join(__dirname, '..', 'backups');
  }

  parseTimestampFromFileName(fileName) {
    const match = fileName.match(/^students-(.+)\.backup\.json$/);
    if (!match) {
      return null;
    }

    const raw = match[1]; 

    const parts = raw.split('T');
    if (parts.length !== 2) {
      return null;
    }

    const datePart = parts[0]; 
    const timePartRaw = parts[1]; 

    const timeParts = timePartRaw.split('-');
    if (timeParts.length < 4) {
      return null;
    }

    const hh = timeParts[0];
    const mm = timeParts[1];
    const ss = timeParts[2];
    const msWithZ = timeParts[3];

    const ms = msWithZ.replace('Z', '');

    const iso = `${datePart}T${hh}:${mm}:${ss}.${ms}Z`;
    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return date;
  }

  async readBackupFiles() {
    let entries;

    try {
      entries = await fs.readdir(this.backupDir);
    } catch (error) {
      this.logger.error(
        'Failed to read backups directory:',
        this.backupDir,
        error
      );
      return [];
    }

    const backupFileNames = entries.filter((name) =>
      name.endsWith('.backup.json')
    );

    const backupFiles = [];

    for (const name of backupFileNames) {
      const fullPath = path.join(this.backupDir, name);

      try {
        const stats = await fs.stat(fullPath);
        const timestamp = this.parseTimestampFromFileName(name);

        backupFiles.push({
          name,
          fullPath,
          stats,
          timestamp
        });
      } catch (error) {
        this.logger.error('Failed to stat backup file:', fullPath, error);
      }
    }

    return backupFiles;
  }

  async generateReport() {
    const backupFiles = await this.readBackupFiles();

    if (backupFiles.length === 0) {
      this.logger.log(
        'Backup report: no backup files found in directory:',
        this.backupDir
      );
      return;
    }

    const amountOfBackupFiles = backupFiles.length;

    let latest = backupFiles[0];

    for (const file of backupFiles) {
      const currentTime = file.timestamp
        ? file.timestamp.getTime()
        : file.stats.mtimeMs;

      const latestTime = latest.timestamp
        ? latest.timestamp.getTime()
        : latest.stats.mtimeMs;

      if (currentTime > latestTime) {
        latest = file;
      }
    }

    const latestTimestamp =
      latest.timestamp || new Date(latest.stats.mtimeMs);

    const countsById = new Map();
    let totalStudentsCount = 0;

    for (const file of backupFiles) {
      try {
        const raw = await fs.readFile(file.fullPath, 'utf-8');
        const students = JSON.parse(raw);

        if (!Array.isArray(students)) {
          this.logger.error(
            'Backup file does not contain an array:',
            file.fullPath
          );
          continue;
        }

        totalStudentsCount += students.length;

        for (const student of students) {
          const id = String(student.id);
          const previous = countsById.get(id) || 0;
          countsById.set(id, previous + 1);
        }
      } catch (error) {
        this.logger.error(
          'Failed to read or parse backup file:',
          file.fullPath,
          error
        );
      }
    }

    const grouped = Array.from(countsById.entries()).map(([id, amount]) => ({
      id,
      amount
    }));

    grouped.sort((a, b) => {
      if (a.id < b.id) return -1;
      if (a.id > b.id) return 1;
      return 0;
    });

    const averageStudentsPerFile =
      amountOfBackupFiles === 0
        ? 0
        : totalStudentsCount / amountOfBackupFiles;

    this.logger.log('===== Backup report =====');
    this.logger.log('Backup directory:', this.backupDir);
    this.logger.log('Amount of backup files:', amountOfBackupFiles);
    this.logger.log(
      'Latest backup file:',
      latest.name,
      'full path:',
      latest.fullPath
    );
    this.logger.log(
      'Latest backup timestamp (parsed):',
      latestTimestamp.toISOString()
    );
    this.logger.log('Grouped students by id (total appearances):');
    this.logger.log(JSON.stringify(grouped, null, 2));
    this.logger.log(
      'Average amount of students in backup files:',
      averageStudentsPerFile
    );
    this.logger.log('===== End of backup report =====');
  }
}

module.exports = BackupReporter;
