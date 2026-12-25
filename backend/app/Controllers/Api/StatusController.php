<?php

namespace App\Controllers\Api;

use App\Libraries\AuthContext;
use App\Models\LeadStatusModel;
use CodeIgniter\HTTP\ResponseInterface;

class StatusController extends BaseApiController
{
    private const ALLOWED_COLORS = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'dark', 'purple'];

    public function index(): ResponseInterface
    {
        $includeAll = $this->request->getGet('all') === '1';

        if ($includeAll && ! AuthContext::isAdmin()) {
            return $this->respondError('Access denied. Administrator privileges required.', 403);
        }

        $db      = db_connect();
        $builder = $db->table('lead_statuses s')
            ->select('s.id, s.name, s.color, s.is_active, s.created_at, s.updated_at, COUNT(l.id) AS lead_count', false)
            ->join('leads l', 'l.status_id = s.id', 'left')
            ->groupBy('s.id, s.name, s.color, s.is_active, s.created_at, s.updated_at')
            ->orderBy('s.id', 'ASC');

        if (! $includeAll) {
            $builder->where('s.is_active', 1);
        }

        $statuses = $builder->get()->getResultArray();
        foreach ($statuses as &$status) {
            $status['id']         = (int) $status['id'];
            $status['is_active']  = (int) $status['is_active'];
            $status['lead_count'] = (int) $status['lead_count'];
        }
        unset($status);

        return $this->response->setStatusCode(200)->setJSON(['data' => $statuses]);
    }

    public function create(): ResponseInterface
    {
        $input = $this->getJsonInput();
        $name  = trim((string) ($input['name'] ?? ''));
        $color = trim((string) ($input['color'] ?? 'secondary'));

        $errors = [];
        if ($name === '') {
            $errors['name'] = 'Status name is required.';
        } elseif (mb_strlen($name) > 80) {
            $errors['name'] = 'Status name must not exceed 80 characters.';
        }
        if (! in_array($color, self::ALLOWED_COLORS, true)) {
            $color = 'secondary';
        }

        $model = new LeadStatusModel();
        if ($name !== '' && $model->where('name', $name)->first()) {
            $errors['name'] = 'A status with this name already exists.';
        }

        if ($errors !== []) {
            return $this->respondError('Validation failed.', 422, $errors);
        }

        $id = $model->insert([
            'name'      => $name,
            'color'     => $color,
            'is_active' => 1,
        ], true);

        $created = $model->find($id);
        return $this->respondSuccess($created, 'Status created successfully.', 201);
    }

    public function update(int $id): ResponseInterface
    {
        $model  = new LeadStatusModel();
        $status = $model->find($id);
        if (! $status) {
            return $this->respondError('Status not found.', 404);
        }

        $input    = $this->getJsonInput();
        $name     = trim((string) ($input['name'] ?? $status['name']));
        $color    = trim((string) ($input['color'] ?? $status['color']));
        $isActive = array_key_exists('is_active', $input) ? ((int) (bool) $input['is_active']) : (int) $status['is_active'];

        $errors = [];
        if ($name === '') {
            $errors['name'] = 'Status name is required.';
        } elseif (mb_strlen($name) > 80) {
            $errors['name'] = 'Status name must not exceed 80 characters.';
        }
        if (! in_array($color, self::ALLOWED_COLORS, true)) {
            $color = (string) $status['color'];
        }

        if ($name !== '' && $model->where('name', $name)->where('id !=', $id)->first()) {
            $errors['name'] = 'A status with this name already exists.';
        }

        if ($errors !== []) {
            return $this->respondError('Validation failed.', 422, $errors);
        }

        $model->update($id, [
            'name'      => $name,
            'color'     => $color,
            'is_active' => $isActive,
        ]);

        return $this->respondSuccess($model->find($id), 'Status updated successfully.');
    }

    public function toggle(int $id): ResponseInterface
    {
        $model  = new LeadStatusModel();
        $status = $model->find($id);
        if (! $status) {
            return $this->respondError('Status not found.', 404);
        }

        $newState = (int) $status['is_active'] === 1 ? 0 : 1;
        $model->update($id, ['is_active' => $newState]);

        $label = $newState === 1 ? 'activated' : 'deactivated';
        return $this->respondSuccess($model->find($id), "Status {$label} successfully.");
    }

    public function delete(int $id): ResponseInterface
    {
        $model  = new LeadStatusModel();
        $status = $model->find($id);
        if (! $status) {
            return $this->respondError('Status not found.', 404);
        }

        $db           = db_connect();
        $leadsCount   = (int) $db->table('leads')->where('status_id', $id)->countAllResults();
        $updatesCount = (int) $db->table('lead_updates')->where('status_id', $id)->countAllResults();

        if ($leadsCount > 0 || $updatesCount > 0) {
            return $this->respondError(
                'This status is assigned to existing leads or follow-up history and cannot be deleted. Please deactivate it instead.',
                409
            );
        }

        $model->delete($id);
        return $this->respondSuccess(null, 'Status deleted successfully.');
    }
}
