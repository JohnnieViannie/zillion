<?php
ini_set('display_errors', 0);
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Origin, X-Requested-With, Content-Type, Accept, Authorization");
header('Content-Type: application/json');
header('Cache-Control: no-cache, no-store, must-revalidate');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

include 'config.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$cycles = ['april', 'october'];
$toggleFile = __DIR__ . '/withdraw_toggles.json';

function getToggles($file)
{
    if (!file_exists($file))
        return ['april' => false, 'october' => false];
    return json_decode(file_get_contents($file), true) ?: ['april' => false, 'october' => false];
}

function parseDateTime($value)
{
    if ($value === null || $value === '')
        return null;
    $ts = strtotime($value);
    if ($ts === false)
        throw new InvalidArgumentException('Invalid date: ' . $value);
    return date('Y-m-d H:i:s', $ts);
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true) ?: [];

        // Handle toggle requests
        if (isset($input['action']) && $input['action'] === 'toggle') {
            $cycle = $input['cycle'] ?? '';
            if (!in_array($cycle, $cycles, true))
                throw new InvalidArgumentException('Invalid cycle');

            $toggles = getToggles($toggleFile);
            $toggles[$cycle] = (bool) $input['enabled'];
            file_put_contents($toggleFile, json_encode($toggles));

            echo json_encode(['status' => 'success']);
            exit;
        }

        // Handle saving schedule dates
        $cycle = $input['cycle'] ?? '';
        if (!in_array($cycle, $cycles, true))
            throw new InvalidArgumentException('Cycle must be april or october.');
        $opens = parseDateTime($input['opens_at'] ?? null);
        $closes = parseDateTime($input['closes_at'] ?? null);

        $stmt = $pdo->prepare("
            INSERT INTO withdraw_schedule (cycle, opens_at, closes_at) VALUES (:cycle, :opens, :closes)
            ON DUPLICATE KEY UPDATE opens_at = VALUES(opens_at), closes_at = VALUES(closes_at)
        ");
        $stmt->execute([':cycle' => $cycle, ':opens' => $opens, ':closes' => $closes]);
    }

    // 1. Get schedule dates
    $rows = $pdo->query("SELECT cycle, opens_at, closes_at FROM withdraw_schedule")->fetchAll(PDO::FETCH_ASSOC);
    $byCycle = [];
    foreach ($rows as $row) {
        $byCycle[$row['cycle']] = $row;
    }

    // 2. Get accurate member counts, excluding deleted users (matches your Header exactly)
    $countQuery = $pdo->query("
        SELECT COALESCE(withdraw_cycle, 'october') as cycle, COUNT(*) as c 
        FROM users 
        WHERE deleted_at IS NULL 
        GROUP BY COALESCE(withdraw_cycle, 'october')
    ")->fetchAll(PDO::FETCH_KEY_PAIR);

    $toggles = getToggles($toggleFile);
    $now = time();
    $schedule = [];

    foreach ($cycles as $cycle) {
        $opens = !empty($byCycle[$cycle]['opens_at']) ? strtotime($byCycle[$cycle]['opens_at']) : null;
        $closes = !empty($byCycle[$cycle]['closes_at']) ? strtotime($byCycle[$cycle]['closes_at']) : null;

        $schedule[] = [
            'cycle' => $cycle,
            'opens_at' => $opens ? date('c', $opens) : null,
            'closes_at' => $closes ? date('c', $closes) : null,
            'withdrawals_enabled' => $toggles[$cycle] ?? false,
            'member_count' => (int) ($countQuery[$cycle] ?? 0),
        ];
    }

    echo json_encode([
        'status' => 'success',
        'schedule' => $schedule,
        'server_now' => date('c', $now),
    ]);
} catch (Exception $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}