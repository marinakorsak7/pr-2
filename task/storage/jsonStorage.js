const fs = require('fs').promises;
const path = require('path');

const filePath = path.join(__dirname, '..', 'students.json');

async function saveToJSON(students) {
  const json = JSON.stringify(students, null, 2);

  try {
    await fs.writeFile(filePath, json, 'utf-8');
  } catch (error) {
    console.error('Ошибка при сохранении студентов в students.json:', error);
    throw error;
  }
}

async function loadJSON() {
  try {
    const data = await fs.readFile(filePath, 'utf-8');
    const students = JSON.parse(data);
    return students;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }

    console.error('Ошибка при чтении students.json:', error);
    throw error;
  }
}

module.exports = {
  saveToJSON,
  loadJSON
};
