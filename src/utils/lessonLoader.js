const lessonModules = import.meta.glob('../data/lessons/lesson*.json', { eager: true });

const lessons = {};
for (const path in lessonModules) {
  const data = lessonModules[path].default || lessonModules[path];
  lessons[data.id] = data;
}

function lessonGrade(lesson) {
  return lesson.grade || 6;
}

export function getLesson(id) {
  return lessons[id] || null;
}

export function getAllLessons(grade) {
  const all = Object.values(lessons).sort((a, b) => a.id - b.id);
  if (grade == null) return all;
  return all.filter((l) => lessonGrade(l) === grade);
}

export function getLessonsByWeek(weekNumber, grade) {
  return Object.values(lessons)
    .filter((l) => l.week === weekNumber && (grade == null || lessonGrade(l) === grade))
    .sort((a, b) => a.id - b.id);
}
