import { useState, useEffect } from 'react';
import axios from 'axios';
import { Camera, UserRound } from 'lucide-react';
import MyData from '../hooks/user';
import { Alert, Avatar, Button, Card, CardFooter, CardHeader, Skeleton } from './ui';
import { avatarUrl, getStoredUser } from '../lib/user';

interface UserDetails {
  email: string;
  profile_picture: string;
}

interface UserResponse {
  data: {
    userDetails: UserDetails;
  };
}

function ProfilePictureSection() {
  const { userData, isLoading, error: hookError } = MyData() as unknown as {
    userData: UserResponse | null;
    isLoading: boolean;
    error: Error | null;
  };

  const [newProfilePicture, setNewProfilePicture] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [currentProfilePicture, setCurrentProfilePicture] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const stored = getStoredUser();
  const fullName = [stored.first_name, stored.last_name].filter(Boolean).join(' ');

  const handlePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewProfilePicture(file);
      setPreview(URL.createObjectURL(file));
      setSuccess('');
      setError('');
    }
  };

  useEffect(() => {
    if (userData) {
      setEmail(userData.data.userDetails.email);
      setCurrentProfilePicture(userData.data.userDetails.profile_picture);
    }
    if (hookError) {
      setError(hookError.message);
    }
  }, [userData, hookError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfilePicture) {
      setError('Please select a new profile picture.');
      return;
    }

    setIsUploading(true);

    const formData = new FormData();
    formData.append('email', email);
    formData.append('profilePicture', newProfilePicture);

    try {
      const response = await axios.post('https://zillioncapital.app/server/upload_pic.php', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      if (response.data.status === 'success') {
        setSuccess('Profile picture successfully updated');
        setError('');
      } else {
        setError('Failed to update profile picture. Please try again.');
        setSuccess('');
      }
    } catch (err) {
      setError('An error occurred while updating the profile picture. Please try again.');
      setSuccess('');
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card className="h-full">
      <form onSubmit={handleSubmit} className="flex h-full flex-col">
        <CardHeader title="Profile photo" description="This is shown across your account." icon={<UserRound className="h-5 w-5" />} />
        <div className="flex flex-1 flex-col items-center gap-4 p-6 text-center">
          {isLoading ? (
            <Skeleton className="h-28 w-28 rounded-full" />
          ) : (
            <label htmlFor="profilePicture" className="group relative cursor-pointer">
              <Avatar
                src={preview || (currentProfilePicture ? avatarUrl(currentProfilePicture) : undefined)}
                name={fullName}
                size="xl"
                className="!h-28 !w-28 ring-4 ring-brand-50"
              />
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-900/50 opacity-0 transition group-hover:opacity-100">
                <Camera className="h-6 w-6 text-white" />
              </span>
              <span className="absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white shadow ring-2 ring-white">
                <Camera className="h-4 w-4" />
              </span>
            </label>
          )}
          <input type="file" id="profilePicture" accept="image/*" onChange={handlePictureChange} className="sr-only" />
          <div>
            <p className="font-display font-semibold text-slate-900">{fullName || 'Your name'}</p>
            <p className="text-sm text-slate-500">{email || stored.email}</p>
          </div>
          <p className="text-xs text-slate-500">Click the photo to choose a new image. JPG or PNG work best.</p>
          {error && <Alert tone="error" className="w-full text-left">{error}</Alert>}
          {success && <Alert tone="success" className="w-full text-left">{success}</Alert>}
        </div>
        <CardFooter className="justify-end">
          <Button type="submit" loading={isUploading} disabled={!newProfilePicture}>
            {isUploading ? 'Uploading...' : 'Save photo'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export default ProfilePictureSection;
