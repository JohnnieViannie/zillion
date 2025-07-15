<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

include'config.php';
// Function to update profile picture
function updateProfilePicture($email, $profilePicturePath)
{
    global $pdo;

    $sql = "UPDATE users SET profile_picture = :profile_picture WHERE email = :email";
    $stmt = $pdo->prepare($sql);
    $stmt->bindParam(':profile_picture', $profilePicturePath, PDO::PARAM_STR);
    $stmt->bindParam(':email', $email, PDO::PARAM_STR);

    return $stmt->execute();
}

// Function to handle profile picture upload
function handleProfilePictureUpload()
{
    // Validate that a file was uploaded
    if (isset($_FILES['profilePicture']) && $_FILES['profilePicture']['error'] === UPLOAD_ERR_OK) {
        $fileTmpPath = $_FILES['profilePicture']['tmp_name'];
        $fileName = $_FILES['profilePicture']['name'];
        $fileSize = $_FILES['profilePicture']['size'];
        $fileType = $_FILES['profilePicture']['type'];
        $fileNameCmps = explode(".", $fileName);
        $fileExtension = strtolower(end($fileNameCmps));

        // Validate file extensions
        $allowedfileExtensions = array('jpg', 'jpeg', 'png', 'gif');
        if (in_array($fileExtension, $allowedfileExtensions)) {
            // Validate file size (max 5MB)
            if ($fileSize < 5 * 1024 * 1024) {
                // Set the destination path
                $uploadFileDir = './uploads/profile_pictures/';
                $dest_path = $uploadFileDir . md5(time() . $fileName) . '.' . $fileExtension;

                // Check and create the directory if it doesn't exist
                if (!is_dir($uploadFileDir)) {
                    mkdir($uploadFileDir, 0777, true);
                }

                // Move the file to the destination path
                if (move_uploaded_file($fileTmpPath, $dest_path)) {
                    return $dest_path;
                } else {
                    throw new Exception("There was an error moving the uploaded file.");
                }
            } else {
                throw new Exception("File size exceeds the maximum limit of 5MB.");
            }
        } else {
            throw new Exception("Invalid file type. Only JPG, JPEG, PNG, and GIF files are allowed.");
        }
    } else {
        throw new Exception("No file uploaded or there was an upload error.");
    }
}

// Main logic
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        // Assuming the user's email is passed via POST (secure session recommended)
        $email = $_POST['email'];

        // Handle the file upload
        $uploadedFilePath = handleProfilePictureUpload();

        // Update the profile picture in the database
        if (updateProfilePicture($email, $uploadedFilePath)) {
            echo json_encode(['status' => 'success', 'message' => 'Profile picture updated successfully.', 'path'=>$uploadedFilePath]);
        } else {
            throw new Exception("Failed to update profile picture in the database.");
        }
    } catch (Exception $e) {
        echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
    }
} else {
    echo json_encode(['status' => 'error', 'message' => 'Invalid request method.']);
}