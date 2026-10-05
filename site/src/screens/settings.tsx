import PasswordSection from '../components/password';
import ProfilePictureSection from '../components/profilepic';
import ContactSupport from '../components/contactSupport';
import { PageHeader } from '../components/layout/DashboardLayout';

function Settings() {
  return (
    <>
      <PageHeader title="Account settings" description="Manage your profile photo and keep your account secure." />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <ProfilePictureSection />
        </div>
        <div className="lg:col-span-3">
          <PasswordSection />
        </div>
        <div className="lg:col-span-5">
          <ContactSupport />
        </div>
      </div>
    </>
  );
}

export default Settings;
