import { useState, useRef, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Toast from './components/Toast';
import LevelUpModal from './components/LevelUpModal';
import { getRank, getNextRank } from './utils/ranks';
import Home from './pages/Home';
import LearnPage from './pages/LearnPage';
import Lesson from './pages/Lesson';
import OlympiadsPage from './pages/OlympiadsPage';
import OlympiadSolve from './pages/OlympiadSolve';
import StatsPage from './pages/StatsPage';
import CalendarPage from './pages/CalendarPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import { useProgress } from './hooks/useProgress';
import { useTheme } from './hooks/useTheme';

export default function App() {
  const {
    progress,
    authLoading,
    lastBadge,
    syncStatus,
    register,
    login,
    logout,
    resetPassword,
    markTheoryRead,
    completeTask,
    markLessonComplete,
    saveQuizScore,
    saveOlympiadResult,
    completeOnboarding,
    awardBadge,
    clearLastBadge,
    resetProgress,
  } = useProgress();

  const { mode: themeMode, setMode: setThemeMode } = useTheme();

  const [levelUpRank, setLevelUpRank] = useState(null);
  const prevRankName = useRef(getRank(progress.totalPoints).name);

  useEffect(() => {
    const currentRank = getRank(progress.totalPoints);
    if (currentRank.name !== prevRankName.current && progress.totalPoints > 0) {
      setTimeout(() => {
        setLevelUpRank({
          rank: currentRank,
          nextRank: getNextRank(progress.totalPoints),
          points: progress.totalPoints,
        });
      }, 600);
    }
    prevRankName.current = currentRank.name;
  }, [progress.totalPoints]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-canvas)' }}>
        <div className="w-8 h-8 rounded-full border-3 border-t-transparent animate-spin" style={{ borderColor: 'var(--color-brand)', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Layout progress={progress} syncStatus={syncStatus}>
        <Routes>
          <Route path="/" element={<Home progress={progress} register={register} login={login} resetPassword={resetPassword} completeOnboarding={completeOnboarding} />} />
          <Route path="/learn" element={<LearnPage progress={progress} />} />
          <Route
            path="/lesson/:id"
            element={
              <Lesson
                progress={progress}
                markTheoryRead={markTheoryRead}
                completeTask={completeTask}
                markLessonComplete={markLessonComplete}
                saveQuizScore={saveQuizScore}
                awardBadge={awardBadge}
              />
            }
          />
          <Route path="/olympiads" element={<OlympiadsPage progress={progress} />} />
          <Route path="/olympiads/:id" element={<OlympiadSolve progress={progress} saveOlympiadResult={saveOlympiadResult} />} />
          <Route path="/stats" element={<StatsPage progress={progress} />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/profile" element={<ProfilePage progress={progress} resetProgress={resetProgress} logout={logout} syncStatus={syncStatus} themeMode={themeMode} setThemeMode={setThemeMode} />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </Layout>
      {lastBadge && <Toast badgeId={lastBadge} onDone={clearLastBadge} />}
      {levelUpRank && (
        <LevelUpModal
          rank={levelUpRank.rank}
          nextRank={levelUpRank.nextRank}
          points={levelUpRank.points}
          onClose={() => setLevelUpRank(null)}
        />
      )}
    </BrowserRouter>
  );
}
