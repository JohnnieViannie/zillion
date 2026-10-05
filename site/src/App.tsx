import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './screens/login';
import SignUp from './screens/signup';
import Dashboard from './screens/dashboard';
import Admin from './screens/admin';
import ForgotPassword from './screens/forgot';
import ChangePassword from './screens/changepassword';
import MemberLogin from './screens/memberLogin';
import MemberSetPassword from './screens/memberSetPassword';
import MemberPortal from './screens/memberPortal';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/forgot" element={<ForgotPassword />} />
        <Route path="/changepassword" element={<ChangePassword />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/dashboard/*" element={<Dashboard />} />
        <Route path="/admin/*" element={<Admin />} />
        <Route path="/member-login" element={<MemberLogin />} />
        <Route path="/member-set-password" element={<MemberSetPassword />} />
        <Route path="/member/*" element={<MemberPortal />} />
      </Routes>
    </Router>
  );
}

export default App;
