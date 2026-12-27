import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import MainLayout from "./layouts/MainLayout";
import TeacherLayout from "./layouts/TeacherLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import TeacherRoute from "./components/TeacherRoute";
import GuestRoute from "./components/GuestRoute";
import PageLoader from "./components/PageLoader";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const MoodTracker = lazy(() => import("./pages/MoodTracker"));
const WaterTracker = lazy(() => import("./pages/WaterTracker"));
const SleepTracker = lazy(() => import("./pages/SleepTracker"));
const StressMonitor = lazy(() => import("./pages/StressMonitor"));
const FitnessChallenge = lazy(() => import("./pages/FitnessChallenge"));
const Appointments = lazy(() => import("./pages/Appointments"));
const AIChat = lazy(() => import("./pages/AIChat"));
const Profile = lazy(() => import("./pages/Profile"));
const WellnessRPG = lazy(() => import("./pages/WellnessRPG"));
const Meditation = lazy(() => import("./pages/Meditation"));
const BurnoutSurvey = lazy(() => import("./pages/BurnoutSurvey"));
const Community = lazy(() => import("./pages/Community"));
const Reports = lazy(() => import("./pages/Reports"));
const Reminders = lazy(() => import("./pages/Reminders"));
const Emergency = lazy(() => import("./pages/Emergency"));
const Futureverse = lazy(() => import("./pages/Futureverse"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const TeacherLogin = lazy(() => import("./pages/TeacherLogin"));
const TeacherRegister = lazy(() => import("./pages/TeacherRegister"));
const TeacherDashboard = lazy(() => import("./pages/TeacherDashboard"));
const NotFound = lazy(() => import("./pages/NotFound"));

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/teacher/login" element={<TeacherLogin />} />
          <Route path="/teacher/register" element={<TeacherRegister />} />
        </Route>

        <Route element={<TeacherRoute />}>
          <Route element={<TeacherLayout />}>
            <Route path="/teacher" element={<TeacherDashboard />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/futureverse" element={<Futureverse />} />
            <Route path="/mood" element={<MoodTracker />} />
            <Route path="/water" element={<WaterTracker />} />
            <Route path="/sleep" element={<SleepTracker />} />
            <Route path="/stress" element={<StressMonitor />} />
            <Route path="/fitness" element={<FitnessChallenge />} />
            <Route path="/meditation" element={<Meditation />} />
            <Route path="/community" element={<Community />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/reminders" element={<Reminders />} />
            <Route path="/survey" element={<BurnoutSurvey />} />
            <Route path="/appointments" element={<Appointments />} />
            <Route path="/ai-chat" element={<AIChat />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/rpg" element={<WellnessRPG />} />
            <Route path="/emergency" element={<Emergency />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default App;
