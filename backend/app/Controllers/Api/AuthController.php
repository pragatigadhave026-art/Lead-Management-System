<?php

namespace App\Controllers\Api;

use App\Libraries\AuthContext;
use App\Libraries\JwtHelper;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;

class AuthController extends BaseApiController
{
    public function login(): ResponseInterface
    {
        $input    = $this->getJsonInput();
        $email    = strtolower(trim((string) ($input['email'] ?? '')));
        $password = (string) ($input['password'] ?? '');

        $errors = [];
        if ($email === '') {
            $errors['email'] = 'Email is required.';
        } elseif (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Please enter a valid email address.';
        }
        if ($password === '') {
            $errors['password'] = 'Password is required.';
        }
        if ($errors !== []) {
            return $this->respondError('Validation failed.', 422, $errors);
        }

        $userModel = new UserModel();
        $user      = $userModel->where('email', $email)->first();

        if (! $user || ! password_verify($password, (string) $user['password'])) {
            return $this->respondError('Invalid email or password.', 401);
        }

        if ((int) $user['is_active'] !== 1) {
            return $this->respondError('Your account is inactive. Please contact an administrator.', 403);
        }

        $token = JwtHelper::encode([
            'sub'  => (int) $user['id'],
            'role' => (string) $user['role'],
        ]);

        return $this->response->setStatusCode(200)->setJSON([
            'message' => 'Login successful.',
            'token'   => $token,
            'user'    => [
                'id'         => (int) $user['id'],
                'name'       => $user['name'],
                'email'      => $user['email'],
                'role'       => $user['role'],
                'is_active'  => (int) $user['is_active'],
                'created_at' => $user['created_at'],
            ],
        ]);
    }

    public function me(): ResponseInterface
    {
        return $this->response->setStatusCode(200)->setJSON([
            'user' => AuthContext::user(),
        ]);
    }

    public function logout(): ResponseInterface
    {
        // Stateless JWT logout; client clears token.
        return $this->respondSuccess(null, 'Logged out successfully.');
    }
}
