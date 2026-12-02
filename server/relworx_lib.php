<?php
// Shared helpers for Relworx mobile-money payouts (send-payment).
// Used by withdraw.php, addWithdraw.php, admin_withdraw.php and accept_loan.php so that
// every payout has a time limit and the user is told Relworx's own reason when it fails.

const RELWORX_CONNECT_TIMEOUT = 15; // seconds to reach Relworx
const RELWORX_TIMEOUT = 60;         // seconds for the whole request

/** Call right after creating the curl handle for a Relworx request. */
function relworx_set_timeouts($ch)
{
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, RELWORX_CONNECT_TIMEOUT);
    curl_setopt($ch, CURLOPT_TIMEOUT, RELWORX_TIMEOUT);
}

/** A message a person can read, built from what Relworx (or curl) returned. */
function relworx_error_message($result, $curlError, $rawResponse = null)
{
    if ($curlError) {
        if (stripos($curlError, 'timed out') !== false || stripos($curlError, 'timeout') !== false) {
            return 'Relworx did not reply within ' . RELWORX_TIMEOUT . ' seconds. The money may still be sent, '
                . 'so check the Relworx dashboard before trying again.';
        }
        return 'Could not reach Relworx: ' . $curlError;
    }

    if (is_array($result)) {
        $parts = [];
        foreach (['message', 'error', 'error_message', 'detail'] as $key) {
            if (!empty($result[$key]) && is_string($result[$key])) {
                $parts[] = trim($result[$key]);
            }
        }
        if (!empty($result['errors'])) {
            $errors = $result['errors'];
            if (is_array($errors)) {
                foreach ($errors as $field => $list) {
                    $prefix = is_string($field) ? $field . ' ' : '';
                    foreach ((array) $list as $v) {
                        if (is_string($v) && $v !== '') {
                            $parts[] = trim($prefix . $v);
                        }
                    }
                }
            } elseif (is_string($errors)) {
                $parts[] = trim($errors);
            }
        }
        $parts = array_values(array_unique($parts));
        if ($parts) {
            return 'Relworx: ' . implode(' ', $parts);
        }
        if (!empty($result['error_code'])) {
            return 'Relworx refused the payment (code ' . $result['error_code'] . ').';
        }
    }

    if (is_string($rawResponse) && trim($rawResponse) !== '') {
        return 'Relworx returned an unexpected reply: ' . substr(strip_tags(trim($rawResponse)), 0, 200);
    }
    return 'Relworx returned an empty reply. Please try again.';
}

/** Relworx's own message on success (e.g. "Request payment in progress."), or null. */
function relworx_success_message($result)
{
    return (is_array($result) && !empty($result['message']) && is_string($result['message'])) ? $result['message'] : null;
}
