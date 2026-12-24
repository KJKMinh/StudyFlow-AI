import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import AudioPlayerBar from './components/AudioPlayerBar';
import Dashboard from './pages/Dashboard';
import CreatePlan from './pages/CreatePlan';
import PlanDetail from './pages/PlanDetail';
import LessonStudio from './pages/LessonStudio';
import AudioHub from './pages/AudioHub';
import Settings from './pages/Settings';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { StudyProvider } from './contexts/StudyContext';
import { AudioProvider } from './contexts/AudioContext';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <StudyProvider>
          <AudioProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Layout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="create" element={<CreatePlan />} />
                  <Route path="plan/:planId" element={<PlanDetail />} />
                  <Route path="audio-hub" element={<AudioHub />} />
                  <Route path="settings" element={<Settings />} />
                </Route>
                {/* Interactive Lesson Studio uses a dedicated full-screen focused layout */}
                <Route path="/plan/:planId/lesson/:lessonId" element={<LessonStudio />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              {/* Persistent Floating Mini-Player stays alive across all routes */}
              <AudioPlayerBar />
            </BrowserRouter>
          </AudioProvider>
        </StudyProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
