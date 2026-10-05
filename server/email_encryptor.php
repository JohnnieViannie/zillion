<?php
// email_encryptor.php
// Provides encrypt_email( $email) and decrypt_email($encrypted) functions using AES-256-CBC

define('EMAIL_ENCRYPTION_KEY', 'your-32-char-secret-key-1234567890123456'); // 32 chars for AES-256

function encrypt_email($email) {
    $key = EMAIL_ENCRYPTION_KEY;
    $iv = openssl_random_pseudo_bytes(16);
    $encrypted = openssl_encrypt($email, 'AES-256-CBC', $key, 0, $iv);
    // Store IV with encrypted data (base64-encoded)
    return base64_encode($iv . $encrypted);
}

function decrypt_email($encrypted) {
    $key = EMAIL_ENCRYPTION_KEY;
    $data = base64_decode($encrypted);
    $iv = substr($data, 0, 16);
    $ciphertext = substr($data, 16);
    return openssl_decrypt($ciphertext, 'AES-256-CBC', $key, 0, $iv);
} 