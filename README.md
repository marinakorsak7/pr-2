# Node.js Practical Task 2
Student Management System (Node.js)

A compact Node.js project demonstrating asynchronous file operations, event-driven architecture, automated data backups, and backup reporting.

Features
1. Asynchronous JSON Storage

Reads and writes student data using fs.promises.

Stores all students in students.json.

2. Student Management

Implemented operations:

Add / remove student

Find by ID

Find by group

Get all students

Calculate average age

3. EventEmitter Integration

All student operations emit custom events:

student:added

student:removed

student:requested

students:all

students:byGroup

students:averageAge

Backup events:

backup:success

backup:error

4. Automated Backup Service

Creates backup files every N milliseconds.

Backup filename format:

students-<timestamp>.backup.json


Prevents overlapping I/O operations.

Throws an error if a pending backup lasts 3 intervals.

5. Backup Reporter

Reads all .backup.json files and prints:

Total number of backup files

Latest backup file + parsed timestamp

Student ID appearance frequency across all backups

Average number of students per backup file

Run report mode:

node task/index.js --report-backups

Run the App

Normal mode:

node task/index.js --verbose


Report mode:

node task/index.js --report-backups --verbose

This project includes all tasks from 1 to 5.