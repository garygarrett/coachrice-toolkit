import { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { VisibilityProvider } from './context/VisibilityContext'
import ProtectedRoute from './components/ProtectedRoute'
import FAQGuide from './pages/FAQGuide'
import GuestRoute from './components/GuestRoute'
import Login from './pages/Login'
import LoginHome from './pages/LoginHome'
import AccessCodeEntry from './pages/AccessCodeEntry'
import AccountSignIn from './pages/AccountSignIn'
import TranscriptScorerGuest from './pages/tools/TranscriptScorerGuest'
import SetPassword from './pages/SetPassword'
import Agreements from './pages/Agreements'
import CoachDashboard from './pages/CoachDashboard'
import MentorHome from './pages/MentorHome'
import Trends from './pages/Trends'
import Settings from './pages/Settings'
import History from './pages/History'
import AdminHistory from './pages/AdminHistory'
import AdminParticipants from './pages/AdminParticipants'
import AdminPanel from './pages/AdminPanel'
import Exam from './pages/tools/Exam'
import TranscriptScorer from './pages/tools/TranscriptScorer'
import AIClient from './pages/tools/AIClient'
import InternalAssessor from './pages/tools/InternalAssessor'
import AudioToTranscript from './pages/tools/AudioToTranscript'
import SessionObservation from './pages/tools/SessionObservation'
import AssessorTest from './pages/tools/AssessorTest'

/**
 * Detects when a user arrives via an invite email link.
 * Supabase puts `type=invite` in the URL hash; we catch it here
 * and redirect to /set-password before the hash is cleared.
 */
function InviteRedirect() {
  const navigate = useNavigate()

  useEffect(() => {
    if (window.location.hash.includes('type=invite')) {
      navigate('/set-password', { replace: true })
    }
  }, [navigate])

  return null
}

export default function App() {
  return (
    <AuthProvider>
      <VisibilityProvider>
        <InviteRedirect />
        <Routes>
        <Route path="/" element={<Navigate to="/access" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/access" element={<LoginHome />} />
        <Route path="/access/student" element={<AccessCodeEntry />} />
        <Route path="/access/mentor" element={<AccountSignIn kind="mentor" />} />
        <Route path="/access/admin" element={<AccountSignIn kind="admin" />} />
        <Route path="/access/transcript" element={<GuestRoute><TranscriptScorerGuest /></GuestRoute>} />
        <Route path="/set-password" element={<SetPassword />} />
        <Route path="/agreements" element={<Agreements />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRole="any">
              <CoachDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/home"
          element={
            <ProtectedRoute allowedRole={['mentor', 'admin_tools']}>
              <MentorHome />
            </ProtectedRoute>
          }
        />
        <Route
          path="/trends"
          element={
            <ProtectedRoute allowedRole={['mentor', 'admin_tools', 'admin']}>
              <Trends />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute allowedRole={['coach', 'mentor', 'admin_tools', 'admin']}>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute allowedRole="any">
              <History />
            </ProtectedRoute>
          }
        />
        <Route
          path="/guide"
          element={
            <ProtectedRoute allowedRole={['coach', 'mentor', 'admin_tools', 'admin']}>
              <FAQGuide />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminPanel />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/history"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/participants"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminParticipants />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/config"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminPanel section="config" />
            </ProtectedRoute>
          }
        />
        <Route path="/admin/analytics" element={<Navigate to="/admin/history" replace />} />
        <Route
          path="/tools/exam"
          element={
            <ProtectedRoute allowedRole="any">
              <Exam />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tools/transcript"
          element={
            <ProtectedRoute allowedRole="any">
              <TranscriptScorer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tools/ai"
          element={
            <ProtectedRoute allowedRole="any">
              <AIClient />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tools/assessor"
          element={
            <ProtectedRoute allowedRole={['admin', 'admin_tools']}>
              <InternalAssessor />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tools/audio"
          element={
            <ProtectedRoute allowedRole={['admin', 'admin_tools']}>
              <AudioToTranscript />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tools/session-observation"
          element={
            <ProtectedRoute allowedRole={['admin', 'admin_tools', 'mentor']}>
              <SessionObservation />
            </ProtectedRoute>
          }
        />
        <Route path="/tools/competency-review" element={<Navigate to="/tools/session-observation?form=review" replace />} />
        <Route path="/tools/assessor-2025" element={<Navigate to="/tools/assessor?version=2025" replace />} />
        <Route
          path="/tools/assessor-test"
          element={<AssessorTest />}
        />
      </Routes>
      </VisibilityProvider>
    </AuthProvider>
  )
}
