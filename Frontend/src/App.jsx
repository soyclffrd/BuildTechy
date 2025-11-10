import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Login, Register } from './auth';
import { WorkerDashboard, CourseDetail, Assessment, CertificateView, Profile } from './workerdashboard';
import { AdminDashboard, Profile as AdminProfile } from './admindashboard';
import { TrainerDashboard, Profile as TrainerProfile } from './trainerdashboard';
import './App.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<WorkerDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/profile" element={<AdminProfile />} />
        <Route path="/trainer" element={<TrainerDashboard />} />
        <Route path="/trainer/profile" element={<TrainerProfile />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/course/:courseId" element={<CourseDetail />} />
        <Route path="/course/:courseId/assessment" element={<Assessment />} />
        <Route path="/certificate/:courseId" element={<CertificateView />} />
      </Routes>
    </Router>
  );
}

export default App;
