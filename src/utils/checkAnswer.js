export function normalizeAnswer(str) {
  if (!str) return '';
  return str
    .toString()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/,/g, '.')
    .replace(/[()]/g, '')
    .trim();
}

function checkSingle(userAnswer, correctAnswer) {
  if (correctAnswer === null || correctAnswer === undefined) return null; // proof task
  const user = normalizeAnswer(userAnswer);
  const correct = normalizeAnswer(correctAnswer);
  if (!user) return false;
  if (user === correct) return true;

  // try time comparison (e.g. "7:15" vs "07:15")
  const timeRe = /^(\d{1,2}):(\d{2})$/;
  const userTime = user.match(timeRe);
  const correctTime = correct.match(timeRe);
  if (userTime && correctTime) {
    if (parseInt(userTime[1]) === parseInt(correctTime[1]) && userTime[2] === correctTime[2]) return true;
  }

  // try numeric comparison
  const userNum = parseFloat(user.replace(',', '.'));
  const correctNum = parseFloat(correct.replace(',', '.'));
  if (!isNaN(userNum) && !isNaN(correctNum) && Math.abs(userNum - correctNum) < 0.001) return true;

  // try matching just digits for simple numeric answers
  const userDigits = user.replace(/[^0-9.-]/g, '');
  const correctDigits = correct.replace(/[^0-9.-]/g, '');
  if (userDigits && correctDigits && userDigits === correctDigits) return true;

  return false;
}

export function checkAnswer(userAnswer, correctAnswer) {
  if (Array.isArray(correctAnswer)) {
    if (!Array.isArray(userAnswer)) return false;
    if (userAnswer.length !== correctAnswer.length) return false;
    const remaining = [...correctAnswer];
    for (const ua of userAnswer) {
      const idx = remaining.findIndex((ca) => checkSingle(ua, ca));
      if (idx === -1) return false;
      remaining.splice(idx, 1);
    }
    return true;
  }
  return checkSingle(userAnswer, correctAnswer);
}
