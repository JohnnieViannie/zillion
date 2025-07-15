<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

include 'config.php';

try {
    $data = json_decode(file_get_contents('php://input'), true);

    if (isset($data['user_id'])) {
        $userId = $data['user_id'];
        
        // Fetch all notes from the note table
        $stmt = $pdo->prepare("SELECT id FROM note");
        $stmt->execute();
        $notes = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Check each note if it's already marked as read by the user
        foreach ($notes as $note) {
            $noteId = $note['id'];

            // Check if the note is already marked as read
            $checkStmt = $pdo->prepare("SELECT * FROM read_note WHERE note_id = :note_id AND user_id = :user_id");
            $checkStmt->execute(['note_id' => $noteId, 'user_id' => $userId]);
            $readNote = $checkStmt->fetch();

            if (!$readNote) {
                // If the note is not marked as read, insert a new record
                $created = date('Y-m-d');  // Current date
                $status = '1';  // Status indicating that the note has been read

                $insertStmt = $pdo->prepare("INSERT INTO read_note (note_id, user_id, created, status) VALUES (:note_id, :user_id, :created, :status)");
                $insertStmt->execute([
                    'note_id' => $noteId,
                    'user_id' => $userId,
                    'created' => $created,
                    'status' => $status
                ]);
            }
        }

        echo json_encode(['success' => true, 'message' => 'All notes have been marked as read.']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Invalid input.']);
    }
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
}
?>
