<?php

namespace App\Libraries;

class LeadNormalizer
{
    /**
     * Normalize country code to a consistent "+<digits>" format (e.g., "91" -> "+91", "+ 91" -> "+91").
     */
    public static function normalizeCountryCode(?string $value): string
    {
        $raw = trim((string) $value);
        if ($raw === '') {
            return '';
        }

        // Remove spaces, hyphens, parentheses
        $cleaned = preg_replace('/[\s\-()]+/', '', $raw) ?? '';
        // Strip leading zeros like 0091 -> 91
        if (str_starts_with($cleaned, '00')) {
            $cleaned = '+' . substr($cleaned, 2);
        }
        if (! str_starts_with($cleaned, '+') && preg_match('/^\d+$/', $cleaned)) {
            $cleaned = '+' . $cleaned;
        }

        return $cleaned;
    }

    /**
     * Validate normalized country code (+ followed by 1-4 digits).
     */
    public static function isValidCountryCode(string $countryCode): bool
    {
        return (bool) preg_match('/^\+[1-9]\d{0,3}$/', $countryCode);
    }

    /**
     * Normalize phone number as TEXT (preserving leading zeros, stripping spaces/hyphens/parentheses).
     */
    public static function normalizePhone(?string $value): string
    {
        $raw = trim((string) $value);
        if ($raw === '') {
            return '';
        }

        return preg_replace('/[\s\-()]+/', '', $raw) ?? '';
    }

    /**
     * Validate phone text (digits only after stripping separators, length 6-15).
     */
    public static function isValidPhone(string $phone): bool
    {
        return (bool) preg_match('/^\d{6,15}$/', $phone);
    }

    /**
     * Neutralize spreadsheet formula injection when exporting CSV cells.
     */
    public static function safeCsvValue(?string $value): string
    {
        $str = (string) $value;
        if ($str !== '' && in_array($str[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            // Keep clean phone/country codes like +91 readable only if strictly numeric/plus code
            if (! preg_match('/^\+[1-9]\d{0,3}$/', $str)) {
                return "'" . $str;
            }
        }
        return $str;
    }
}
