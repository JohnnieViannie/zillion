<?php
// Admin member lookup.
// POST { query: "<email | phone in any format | name>" }  or  { user_id: 123 }
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization');
header('Content-Type: application/json');
ini_set('display_errors', 0);

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

include 'config.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

function search_fail(int $code, string $message): void
{
    http_response_code($code);
    echo json_encode(['status' => 'error', 'message' => $message]);
    exit;
}

/** All the ways a Ugandan number may be stored: 2567…, 07…, +2567…, 7… */
function phone_variants(string $raw): array
{
    $digits = preg_replace('/\D+/', '', $raw);
    if ($digits === '') {
        return [];
    }
    if (strpos($digits, '256') === 0) {
        $local = substr($digits, 3);
    } elseif ($digits[0] === '0') {
        $local = substr($digits, 1);
    } else {
        $local = $digits;
    }
    return array_values(array_unique([$digits, '256' . $local, '0' . $local, '+256' . $local, $local]));
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    search_fail(405, 'Invalid request method.');
}

$data = json_decode(file_get_contents('php://input'), true) ?: [];
$query = trim((string) ($data['query'] ?? ''));
$userIdParam = $data['user_id'] ?? null;

try {
    $userId = null;
    $active = 'deleted_at IS NULL';

    if ($userIdParam !== null && $userIdParam !== '') {
        $stmt = $pdo->prepare("SELECT user_id FROM users WHERE user_id = ? AND $active");
        $stmt->execute([(int) $userIdParam]);
        $userId = $stmt->fetchColumn() ?: null;
    } elseif ($query === '') {
        search_fail(400, 'Enter an email, phone number or name.');
    } elseif (strpos($query, '@') !== false) {
        $stmt = $pdo->prepare("SELECT user_id FROM users WHERE LOWER(TRIM(email)) = LOWER(?) AND $active LIMIT 1");
        $stmt->execute([$query]);
        $userId = $stmt->fetchColumn() ?: null;
        if (!$userId) {
            // A group member: show the account they belong to.
            $stmt = $pdo->prepare("SELECT m.group_id FROM members m JOIN users u ON u.user_id = m.group_id AND u.$active WHERE LOWER(TRIM(m.email)) = LOWER(?) LIMIT 1");
            $stmt->execute([$query]);
            $userId = $stmt->fetchColumn() ?: null;
        }
    } elseif (preg_match('/^[\d\s+\-()]{7,}$/', $query)) {
        $variants = phone_variants($query);
        $in = implode(',', array_fill(0, count($variants), '?'));
        $clean = "REPLACE(REPLACE(TRIM(%s), ' ', ''), '-', '')";
        $stmt = $pdo->prepare("SELECT user_id FROM users WHERE " . sprintf($clean, 'phone_number') . " IN ($in) AND $active LIMIT 1");
        $stmt->execute($variants);
        $userId = $stmt->fetchColumn() ?: null;
        if (!$userId) {
            $stmt = $pdo->prepare("SELECT m.group_id FROM members m JOIN users u ON u.user_id = m.group_id AND u.$active WHERE " . sprintf($clean, 'm.phone') . " IN ($in) LIMIT 1");
            $stmt->execute($variants);
            $userId = $stmt->fetchColumn() ?: null;
        }
    } else {
        // Name search: every word must appear in the first or last name.
        $words = preg_split('/\s+/', $query);
        $conds = [];
        $params = [];
        foreach ($words as $w) {
            $conds[] = "CONCAT(first_name, ' ', last_name) LIKE ?";
            $params[] = '%' . $w . '%';
        }
        $stmt = $pdo->prepare("SELECT user_id, first_name, last_name, phone_number, email FROM users WHERE $active AND " . implode(' AND ', $conds) . " ORDER BY first_name, last_name LIMIT 10");
        $stmt->execute($params);
        $matches = $stmt->fetchAll(PDO::FETCH_ASSOC);
        if (count($matches) > 1) {
            echo json_encode(['status' => 'multiple', 'message' => 'Several members match. Pick one.', 'matches' => $matches]);
            exit;
        }
        $userId = $matches[0]['user_id'] ?? null;
    }

    if (!$userId) {
        search_fail(404, $query !== '' ? "No member found for \"$query\"." : 'Member not found.');
    }

    include 'get_search.php';
} catch (PDOException $e) {
    search_fail(500, 'Database error: ' . $e->getMessage());
}
