import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';
import Login from './screens/login';
import SignUp from './screens/signup';
import Dashboard from './screens/dashboard';
import Admin from './screens/admin';
import Settings from './screens/settings';
import ForgotPassword from './screens/forgot';
import ChangePassword from './screens/changepassword';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/forgot" element={<ForgotPassword />} />
        <Route path="/changepassword" element={<ChangePassword />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/dashboard" element={<Dashboard />}>
          <Route path="settings" element={<Settings />} />
        </Route>
        {/* Nested routes within Admin */}
        <Route path="/admin/*" element={<Admin />} />
      </Routes>
    </Router>
  );
}

export default App;
