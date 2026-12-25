<?php

namespace App\Controllers\Api;

use App\Libraries\AuthContext;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;

class UserController extends BaseApiController
{
    public function index(): ResponseInterface
    {
        $db    = db_connect();
        $users = $db->table('users u')
            ->select('u.id, u.name, u.email, u.role, u.is_active, u.created_at, u.updated_at, COUNT(l.id) AS lead_count', false)
            ->join('leads l', 'l.created_by = u.id', 'left')
            ->groupBy('u.id, u.name, u.email, u.role, u.is_active, u.created_at, u.updated_at')
            ->orderBy('u.id', 'ASC')
            ->get()
            ->getResultArray();

        foreach ($users as &$user) {
            $user['id']         = (int) $user['id'];
            $user['is_active']  = (int) $user['is_active'];
            $user['lead_count'] = (int) $user['lead_count'];
        }
        unset($user);

        return $this->response->setStatusCode(200)->setJSON(['data' => $users]);
    }

    public function create(): ResponseInterface
    {
        $input    = $this->getJsonInput();
        $name     = trim((string) ($input['name'] ?? ''));
        $email    = strtolower(trim((string) ($input['email'] ?? '')));
        $password = (string) ($input['password'] ?? '');
        $role     = strtolower(trim((string) ($input['role'] ?? 'user')));
        $isActive = array_key_exists('is_active', $input) ? (int) (bool) $input['is_active'] : 1;

        $errors = [];
        if ($name === '') {
            $errors['name'] = 'Name is required.';
        } elseif (mb_strlen($name) > 120) {
            $errors['name'] = 'Name must not exceed 120 characters.';
        }

        if ($email === '') {
            $errors['email'] = 'Email is required.';
        } elseif (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Please enter a valid email address.';
        }

        if ($password === '') {
            $errors['password'] = 'Password is required.';
        } elseif (strlen($password) < 6) {
            $errors['password'] = 'Password must be at least 6 characters.';
        }

        if (! in_array($role, ['admin', 'user'], true)) {
            $errors['role'] = 'Role must be either admin or user.';
        }

        $model = new UserModel();
        if ($email !== '' && $model->where('email', $email)->first()) {
            $errors['email'] = 'An account with this email already exists.';
        }

        if ($errors !== []) {
            return $this->respondError('Validation failed.', 422, $errors);
        }

        $id = $model->insert([
            'name'      => $name,
            'email'     => $email,
            'password'  => password_hash($password, PASSWORD_BCRYPT),
            'role'      => $role,
            'is_active' => $isActive,
        ], true);

        $created = $model->select('id, name, email, role, is_active, created_at, updated_at')->find($id);
        return $this->respondSuccess($created, 'User created successfully.', 201);
    }

    public function update(int $id): ResponseInterface
    {
        $model = new UserModel();
        $user  = $model->find($id);
        if (! $user) {
            return $this->respondError('User not found.', 404);
        }

        $input    = $this->getJsonInput();
        $name     = trim((string) ($input['name'] ?? $user['name']));
        $email    = strtolower(trim((string) ($input['email'] ?? $user['email'])));
        $role     = strtolower(trim((string) ($input['role'] ?? $user['role'])));
        $password = (string) ($input['password'] ?? '');
        $isActive = array_key_exists('is_active', $input) ? (int) (bool) $input['is_active'] : (int) $user['is_active'];

        $errors = [];
        if ($name === '') {
            $errors['name'] = 'Name is required.';
        } elseif (mb_strlen($name) > 120) {
            $errors['name'] = 'Name must not exceed 120 characters.';
        }

        if ($email === '') {
            $errors['email'] = 'Email is required.';
        } elseif (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Please enter a valid email address.';
        }

        if (! in_array($role, ['admin', 'user'], true)) {
            $errors['role'] = 'Role must be either admin or user.';
        }

        if ($password !== '' && strlen($password) < 6) {
            $errors['password'] = 'Password must be at least 6 characters.';
        }

        if ($email !== '' && $model->where('email', $email)->where('id !=', $id)->first()) {
            $errors['email'] = 'An account with this email already exists.';
        }

        if ($id === AuthContext::id() && $isActive === 0) {
            return $this->respondError('You cannot deactivate your own account.', 400);
        }

        if ($id === AuthContext::id() && $role !== 'admin') {
            return $this->respondError('You cannot remove administrator privileges from your own account.', 400);
        }

        if ($errors !== []) {
            return $this->respondError('Validation failed.', 422, $errors);
        }

        $data = [
            'name'      => $name,
            'email'     => $email,
            'role'      => $role,
            'is_active' => $isActive,
        ];
        if ($password !== '') {
            $data['password'] = password_hash($password, PASSWORD_BCRYPT);
        }

        $model->update($id, $data);
        $updated = $model->select('id, name, email, role, is_active, created_at, updated_at')->find($id);
        return $this->respondSuccess($updated, 'User updated successfully.');
    }

    public function toggle(int $id): ResponseInterface
    {
        $model = new UserModel();
        $user  = $model->find($id);
        if (! $user) {
            return $this->respondError('User not found.', 404);
        }

        if ($id === AuthContext::id()) {
            return $this->respondError('You cannot deactivate your own account.', 400);
        }

        $newState = (int) $user['is_active'] === 1 ? 0 : 1;
        $model->update($id, ['is_active' => $newState]);

        $updated = $model->select('id, name, email, role, is_active, created_at, updated_at')->find($id);
        $label   = $newState === 1 ? 'activated' : 'deactivated';
        return $this->respondSuccess($updated, "User {$label} successfully.");
    }
}
