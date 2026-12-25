<?php

namespace App\Controllers\Api;

use App\Libraries\AuthContext;
use App\Libraries\LeadNormalizer;
use App\Models\LeadModel;
use App\Models\LeadStatusModel;
use App\Models\LeadUpdateModel;
use CodeIgniter\Database\BaseBuilder;
use CodeIgniter\HTTP\ResponseInterface;

class LeadController extends BaseApiController
{
    private function applyLeadFilters(BaseBuilder $builder, ?string $search, ?string $statusId): void
    {
        // Enforce role-based visibility directly in backend SQL query
        if (! AuthContext::isAdmin()) {
            $builder->where('l.created_by', AuthContext::id());
        }

        if ($statusId !== null && $statusId !== '' && ctype_digit($statusId)) {
            $builder->where('l.status_id', (int) $statusId);
        }

        if ($search !== null && trim($search) !== '') {
            $term        = trim($search);
            $phoneDigits = preg_replace('/[\s\-()]+/', '', $term) ?? $term;
            $builder->groupStart()
                ->like('l.name', $term)
                ->orLike('l.phone', $phoneDigits)
                ->orLike("CONCAT(l.country_code, l.phone)", $phoneDigits)
                ->groupEnd();
        }
    }

    public function index(): ResponseInterface
    {
        $search   = $this->request->getGet('search');
        $statusId = $this->request->getGet('status_id');
        $page     = max(1, (int) ($this->request->getGet('page') ?? 1));
        $perPage  = (int) ($this->request->getGet('per_page') ?? 10);
        $perPage  = max(1, min(100, $perPage));

        $db = db_connect();

        // Count query
        $countBuilder = $db->table('leads l');
        $this->applyLeadFilters($countBuilder, is_string($search) ? $search : null, is_string($statusId) ? $statusId : null);
        $total      = (int) $countBuilder->countAllResults();
        $totalPages = $total > 0 ? (int) ceil($total / $perPage) : 1;
        if ($page > $totalPages) {
            $page = $totalPages;
        }
        $offset = ($page - 1) * $perPage;

        // Data query
        $dataBuilder = $db->table('leads l')
            ->select('l.id, l.name, l.country_code, l.phone, l.status_id, l.created_by, l.created_at, l.updated_at, s.name AS status_name, s.color AS status_color, u.name AS creator_name, u.email AS creator_email')
            ->join('lead_statuses s', 's.id = l.status_id')
            ->join('users u', 'u.id = l.created_by');
        $this->applyLeadFilters($dataBuilder, is_string($search) ? $search : null, is_string($statusId) ? $statusId : null);

        $rows = $dataBuilder
            ->orderBy('l.updated_at', 'DESC')
            ->orderBy('l.id', 'DESC')
            ->limit($perPage, $offset)
            ->get()
            ->getResultArray();

        foreach ($rows as &$row) {
            $row['id']         = (int) $row['id'];
            $row['status_id']  = (int) $row['status_id'];
            $row['created_by'] = (int) $row['created_by'];
        }
        unset($row);

        return $this->response->setStatusCode(200)->setJSON([
            'data' => $rows,
            'meta' => [
                'current_page' => $page,
                'per_page'     => $perPage,
                'total'        => $total,
                'total_pages'  => $totalPages,
            ],
        ]);
    }

    /**
     * Fetch a single lead with creator/status details and enforce ownership check.
     *
     * @return array<string, mixed>|ResponseInterface
     */
    private function findAuthorizedLead(int $id)
    {
        $db   = db_connect();
        $lead = $db->table('leads l')
            ->select('l.id, l.name, l.country_code, l.phone, l.status_id, l.created_by, l.created_at, l.updated_at, s.name AS status_name, s.color AS status_color, s.is_active AS status_is_active, u.name AS creator_name, u.email AS creator_email')
            ->join('lead_statuses s', 's.id = l.status_id')
            ->join('users u', 'u.id = l.created_by')
            ->where('l.id', $id)
            ->get()
            ->getRowArray();

        if (! $lead) {
            return $this->respondError('Lead not found.', 404);
        }

        if (! AuthContext::isAdmin() && (int) $lead['created_by'] !== AuthContext::id()) {
            return $this->respondError('Access denied. You can only access your own leads.', 403);
        }

        $lead['id']               = (int) $lead['id'];
        $lead['status_id']        = (int) $lead['status_id'];
        $lead['created_by']       = (int) $lead['created_by'];
        $lead['status_is_active'] = (int) $lead['status_is_active'];

        return $lead;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function getLeadHistory(int $leadId): array
    {
        $db      = db_connect();
        $updates = $db->table('lead_updates up')
            ->select('up.id, up.lead_id, up.status_id, up.message, up.next_interaction_date, up.updated_by, up.created_at, s.name AS status_name, s.color AS status_color, u.name AS updated_by_name, u.role AS updated_by_role')
            ->join('lead_statuses s', 's.id = up.status_id')
            ->join('users u', 'u.id = up.updated_by')
            ->where('up.lead_id', $leadId)
            ->orderBy('up.created_at', 'DESC')
            ->orderBy('up.id', 'DESC')
            ->get()
            ->getResultArray();

        foreach ($updates as &$update) {
            $update['id']         = (int) $update['id'];
            $update['lead_id']    = (int) $update['lead_id'];
            $update['status_id']  = (int) $update['status_id'];
            $update['updated_by'] = (int) $update['updated_by'];
        }
        unset($update);

        return $updates;
    }

    public function show(int $id): ResponseInterface
    {
        $lead = $this->findAuthorizedLead($id);
        if ($lead instanceof ResponseInterface) {
            return $lead;
        }

        $lead['updates'] = $this->getLeadHistory($id);

        return $this->response->setStatusCode(200)->setJSON(['data' => $lead]);
    }

    /**
     * @param array<string, mixed> $input
     * @return array{data: array<string, mixed>, errors: array<string, string>}
     */
    private function validateLeadInput(array $input, ?int $excludeLeadId = null, ?int $existingStatusId = null): array
    {
        $name        = trim((string) ($input['name'] ?? ''));
        $countryCode = LeadNormalizer::normalizeCountryCode((string) ($input['country_code'] ?? ''));
        $phone       = LeadNormalizer::normalizePhone((string) ($input['phone'] ?? ''));
        $statusRaw   = $input['status_id'] ?? '';
        $statusId    = is_numeric($statusRaw) ? (int) $statusRaw : 0;

        $errors = [];
        if ($name === '') {
            $errors['name'] = 'Lead name is required.';
        } elseif (mb_strlen($name) > 150) {
            $errors['name'] = 'Lead name must not exceed 150 characters.';
        }

        if ($countryCode === '') {
            $errors['country_code'] = 'Country code is required (e.g. +91).';
        } elseif (! LeadNormalizer::isValidCountryCode($countryCode)) {
            $errors['country_code'] = 'Country code must be in a valid format like +91, +1, or +44.';
        }

        if ($phone === '') {
            $errors['phone'] = 'Phone number is required.';
        } elseif (! LeadNormalizer::isValidPhone($phone)) {
            $errors['phone'] = 'Phone number must contain 6 to 15 digits.';
        }

        if ($statusId <= 0) {
            $errors['status_id'] = 'Please select a lead status.';
        } else {
            $statusModel = new LeadStatusModel();
            $status      = $statusModel->find($statusId);
            if (! $status) {
                $errors['status_id'] = 'Selected status does not exist.';
            } elseif ((int) $status['is_active'] !== 1 && $statusId !== $existingStatusId) {
                $errors['status_id'] = 'Selected status is inactive. Please choose an active status.';
            }
        }

        // Duplicate check using (country_code + phone)
        if (! isset($errors['country_code']) && ! isset($errors['phone'])) {
            $leadModel = new LeadModel();
            $dupQuery  = $leadModel->where('country_code', $countryCode)->where('phone', $phone);
            if ($excludeLeadId !== null) {
                $dupQuery->where('id !=', $excludeLeadId);
            }
            if ($dupQuery->first()) {
                $errors['phone'] = "A lead with phone number {$countryCode} {$phone} already exists.";
            }
        }

        return [
            'data' => [
                'name'         => $name,
                'country_code' => $countryCode,
                'phone'        => $phone,
                'status_id'    => $statusId,
            ],
            'errors' => $errors,
        ];
    }

    public function create(): ResponseInterface
    {
        $input      = $this->getJsonInput();
        $validation = $this->validateLeadInput($input);

        if ($validation['errors'] !== []) {
            return $this->respondError('Validation failed.', 422, $validation['errors']);
        }

        $leadModel = new LeadModel();
        $data      = $validation['data'];
        $data['created_by'] = AuthContext::id();

        $id   = $leadModel->insert($data, true);
        $lead = $this->findAuthorizedLead((int) $id);

        return $this->respondSuccess($lead, 'Lead created successfully.', 201);
    }

    public function update(int $id): ResponseInterface
    {
        $existing = $this->findAuthorizedLead($id);
        if ($existing instanceof ResponseInterface) {
            return $existing;
        }

        $input      = $this->getJsonInput();
        $validation = $this->validateLeadInput($input, $id, (int) $existing['status_id']);

        if ($validation['errors'] !== []) {
            return $this->respondError('Validation failed.', 422, $validation['errors']);
        }

        $leadModel = new LeadModel();
        $leadModel->update($id, $validation['data']);

        $updated = $this->findAuthorizedLead($id);
        return $this->respondSuccess($updated, 'Lead updated successfully.');
    }

    public function delete(int $id): ResponseInterface
    {
        $existing = $this->findAuthorizedLead($id);
        if ($existing instanceof ResponseInterface) {
            return $existing;
        }

        $leadModel = new LeadModel();
        $leadModel->delete($id);

        return $this->respondSuccess(null, 'Lead deleted successfully.');
    }

    public function addUpdate(int $id): ResponseInterface
    {
        $lead = $this->findAuthorizedLead($id);
        if ($lead instanceof ResponseInterface) {
            return $lead;
        }

        $input      = $this->getJsonInput();
        $statusRaw  = $input['status_id'] ?? '';
        $statusId   = is_numeric($statusRaw) ? (int) $statusRaw : 0;
        $message    = trim((string) ($input['message'] ?? ''));
        $nextDate   = trim((string) ($input['next_interaction_date'] ?? ''));

        $errors = [];
        if ($statusId <= 0) {
            $errors['status_id'] = 'Please select a status.';
        } else {
            $statusModel = new LeadStatusModel();
            $status      = $statusModel->find($statusId);
            if (! $status) {
                $errors['status_id'] = 'Selected status does not exist.';
            } elseif ((int) $status['is_active'] !== 1 && $statusId !== (int) $lead['status_id']) {
                $errors['status_id'] = 'Selected status is inactive. Please choose an active status.';
            }
        }

        if ($message === '') {
            $errors['message'] = 'Update message / note is required.';
        } elseif (mb_strlen($message) > 2000) {
            $errors['message'] = 'Message must not exceed 2000 characters.';
        }

        if ($nextDate !== '') {
            $parsed = \DateTime::createFromFormat('Y-m-d', $nextDate);
            if (! $parsed || $parsed->format('Y-m-d') !== $nextDate) {
                $errors['next_interaction_date'] = 'Next interaction date must be a valid YYYY-MM-DD date.';
            }
        } else {
            $nextDate = null;
        }

        if ($errors !== []) {
            return $this->respondError('Validation failed.', 422, $errors);
        }

        $now = date('Y-m-d H:i:s');
        $db  = db_connect();
        $db->transStart();

        $updateModel = new LeadUpdateModel();
        $updateModel->insert([
            'lead_id'               => $id,
            'status_id'             => $statusId,
            'message'               => $message,
            'next_interaction_date' => $nextDate,
            'updated_by'            => AuthContext::id(),
            'created_at'            => $now,
        ]);

        $leadModel = new LeadModel();
        $leadModel->update($id, ['status_id' => $statusId]);

        $db->transComplete();

        if (! $db->transStatus()) {
            return $this->respondError('Could not save follow-up update. Please try again.', 500);
        }

        $updatedLead            = $this->findAuthorizedLead($id);
        $updatedLead['updates'] = $this->getLeadHistory($id);

        return $this->respondSuccess($updatedLead, 'Follow-up update added successfully.', 201);
    }

    public function import(): ResponseInterface
    {
        $file = $this->request->getFile('file');
        if (! $file || ! $file->isValid()) {
            return $this->respondError('Please upload a valid CSV file.', 422, [
                'file' => $file ? $file->getErrorString() : 'No file uploaded.',
            ]);
        }

        $ext = strtolower($file->getClientExtension());
        if ($ext !== 'csv') {
            return $this->respondError('Only CSV (.csv) files are supported.', 422, [
                'file' => 'Please upload a .csv file.',
            ]);
        }

        $handle = fopen($file->getTempName(), 'rb');
        if ($handle === false) {
            return $this->respondError('Failed to read uploaded CSV file.', 500);
        }

        $rawHeader = fgetcsv($handle);
        if ($rawHeader === false || $rawHeader === []) {
            fclose($handle);
            return $this->respondError('The uploaded CSV file is empty.', 422);
        }

        // Strip UTF-8 BOM from first header cell if present
        $rawHeader[0] = preg_replace('/^\xEF\xBB\xBF/', '', (string) $rawHeader[0]) ?? (string) $rawHeader[0];

        $headerMap = [];
        foreach ($rawHeader as $idx => $colName) {
            $normalized = strtolower(trim((string) $colName));
            $normalized = str_replace([' ', '-'], '_', $normalized);
            if ($normalized !== '') {
                $headerMap[$normalized] = $idx;
            }
        }

        $requiredColumns = ['name', 'country_code', 'phone', 'status'];
        $missingColumns  = array_values(array_diff($requiredColumns, array_keys($headerMap)));
        if ($missingColumns !== []) {
            fclose($handle);
            return $this->respondError(
                'CSV is missing required column(s): ' . implode(', ', $missingColumns) . '. Expected headers: name, country_code, phone, status.',
                422
            );
        }

        // Preload statuses (case-insensitive map)
        $statusModel = new LeadStatusModel();
        $allStatuses = $statusModel->findAll();
        $statusByName = [];
        foreach ($allStatuses as $st) {
            $statusByName[strtolower(trim((string) $st['name']))] = $st;
        }

        // Preload existing phone combos for fast duplicate checking
        $db            = db_connect();
        $existingPairs = [];
        $existingRows  = $db->table('leads')->select('country_code, phone')->get()->getResultArray();
        foreach ($existingRows as $er) {
            $existingPairs[$er['country_code'] . '|' . $er['phone']] = true;
        }

        $leadModel    = new LeadModel();
        $seenInFile   = [];
        $totalRows    = 0;
        $successCount = 0;
        $failedCount  = 0;
        $errors       = [];
        $rowNumber    = 1; // Header is row 1
        $authUserId   = AuthContext::id();

        while (($row = fgetcsv($handle)) !== false) {
            $rowNumber++;

            // Skip completely blank lines
            $nonEmpty = array_filter($row, static fn ($v) => trim((string) $v) !== '');
            if ($nonEmpty === []) {
                continue;
            }

            $totalRows++;
            $name        = trim((string) ($row[$headerMap['name']] ?? ''));
            $rawCountry  = trim((string) ($row[$headerMap['country_code']] ?? ''));
            $rawPhone    = trim((string) ($row[$headerMap['phone']] ?? ''));
            $statusText  = trim((string) ($row[$headerMap['status']] ?? ''));

            $countryCode = LeadNormalizer::normalizeCountryCode($rawCountry);
            $phone       = LeadNormalizer::normalizePhone($rawPhone);

            $rowErrors = [];
            if ($name === '') {
                $rowErrors[] = 'Name is required.';
            } elseif (mb_strlen($name) > 150) {
                $rowErrors[] = 'Name exceeds 150 characters.';
            }

            if ($countryCode === '') {
                $rowErrors[] = 'Country code is required.';
            } elseif (! LeadNormalizer::isValidCountryCode($countryCode)) {
                $rowErrors[] = "Invalid country code '{$rawCountry}' (expected format e.g. +91).";
            }

            if ($phone === '') {
                $rowErrors[] = 'Phone number is required.';
            } elseif (! LeadNormalizer::isValidPhone($phone)) {
                $rowErrors[] = "Invalid phone number '{$rawPhone}' (must contain 6-15 digits).";
            }

            $statusId = null;
            if ($statusText === '') {
                $rowErrors[] = 'Status is required.';
            } else {
                $key = strtolower($statusText);
                if (! isset($statusByName[$key])) {
                    $rowErrors[] = "Unknown status '{$statusText}'.";
                } elseif ((int) $statusByName[$key]['is_active'] !== 1) {
                    $rowErrors[] = "Status '{$statusText}' is inactive.";
                } else {
                    $statusId = (int) $statusByName[$key]['id'];
                }
            }

            $comboKey = $countryCode . '|' . $phone;
            if ($countryCode !== '' && $phone !== '' && LeadNormalizer::isValidCountryCode($countryCode) && LeadNormalizer::isValidPhone($phone)) {
                if (isset($existingPairs[$comboKey])) {
                    $rowErrors[] = "Duplicate phone number ({$countryCode} {$phone}) already exists in database.";
                } elseif (isset($seenInFile[$comboKey])) {
                    $rowErrors[] = "Duplicate phone number ({$countryCode} {$phone}) repeated in CSV file.";
                }
            }

            if ($rowErrors !== []) {
                $failedCount++;
                $errors[] = [
                    'row'          => $rowNumber,
                    'name'         => $name,
                    'country_code' => $rawCountry,
                    'phone'        => $rawPhone,
                    'status'       => $statusText,
                    'errors'       => $rowErrors,
                ];
                continue;
            }

            $leadModel->insert([
                'name'         => $name,
                'country_code' => $countryCode,
                'phone'        => $phone,
                'status_id'    => $statusId,
                'created_by'   => $authUserId,
            ]);

            $seenInFile[$comboKey]    = true;
            $existingPairs[$comboKey] = true;
            $successCount++;
        }

        fclose($handle);

        return $this->response->setStatusCode(200)->setJSON([
            'message' => "Import completed: {$successCount} succeeded, {$failedCount} failed.",
            'data'    => [
                'total_rows'    => $totalRows,
                'success_count' => $successCount,
                'failed_count'  => $failedCount,
                'errors'        => $errors,
            ],
        ]);
    }

    public function export(): ResponseInterface
    {
        $search   = $this->request->getGet('search');
        $statusId = $this->request->getGet('status_id');

        $db      = db_connect();
        $builder = $db->table('leads l')
            ->select('l.id, l.name, l.country_code, l.phone, s.name AS status_name, u.name AS creator_name, l.created_at, l.updated_at')
            ->join('lead_statuses s', 's.id = l.status_id')
            ->join('users u', 'u.id = l.created_by');

        $this->applyLeadFilters($builder, is_string($search) ? $search : null, is_string($statusId) ? $statusId : null);

        $rows = $builder
            ->orderBy('l.updated_at', 'DESC')
            ->orderBy('l.id', 'DESC')
            ->get()
            ->getResultArray();

        $stream = fopen('php://temp', 'r+b');
        if ($stream === false) {
            return $this->respondError('Failed to generate CSV export.', 500);
        }

        // Add UTF-8 BOM for proper Excel encoding
        fwrite($stream, "\xEF\xBB\xBF");
        fputcsv($stream, ['Lead ID', 'Name', 'Country Code', 'Phone', 'Status', 'Created By', 'Created At', 'Updated At']);

        foreach ($rows as $row) {
            fputcsv($stream, [
                $row['id'],
                LeadNormalizer::safeCsvValue($row['name']),
                LeadNormalizer::safeCsvValue($row['country_code']),
                LeadNormalizer::safeCsvValue($row['phone']),
                LeadNormalizer::safeCsvValue($row['status_name']),
                LeadNormalizer::safeCsvValue($row['creator_name']),
                $row['created_at'],
                $row['updated_at'],
            ]);
        }

        rewind($stream);
        $csvContent = (string) stream_get_contents($stream);
        fclose($stream);

        $filename = 'leads_export_' . date('Y-m-d_His') . '.csv';

        return $this->response
            ->setStatusCode(200)
            ->setHeader('Content-Type', 'text/csv; charset=UTF-8')
            ->setHeader('Content-Disposition', 'attachment; filename="' . $filename . '"')
            ->setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
            ->setBody($csvContent);
    }
}
