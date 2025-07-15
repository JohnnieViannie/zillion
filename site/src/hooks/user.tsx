import { useState, useEffect } from 'react';
import axios from 'axios';

// Define types for user data and API response
interface UserDetails {
  // Add appropriate fields based on the structure of your user details
  [key: string]: any;
}

interface UserResponse {
  userDetails: UserDetails;
}

interface UserData {
  user?: {
    user_id: string;
  };
}

const MyData = () => {
  // Explicitly type the state variables
  const [userData, setUserData] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);

      const storedUserData = localStorage.getItem('userData');
      if (storedUserData) {
        try {
          const parsedUserData: UserData = JSON.parse(storedUserData);
          const userId = parsedUserData.user?.user_id;

          if (!userId) {
            throw new Error('User ID is not available');
          }

          // Sending a POST request with the userId as part of requestData
          const response = await axios.post<UserResponse>(
            "https://zillioncapital.app/server/userData.php", 
            { id: userId }
          );

          // Store the fetched data in the state
       
          setUserData(response.data);
          // Optionally store part of the response in localStorage
          const userDetailsJSON = JSON.stringify(response.data.userDetails);
          localStorage.setItem('userDetails', userDetailsJSON);

        } catch (error: unknown) {
          if (error instanceof Error) {
            setError(error);
          } else {
            setError(new Error('An unknown error occurred'));
          }
        } finally {
          setIsLoading(false);
        }
      } else {
        setError(new Error('No user data found in localStorage'));
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  return { userData, isLoading, error };
};

export default MyData;
