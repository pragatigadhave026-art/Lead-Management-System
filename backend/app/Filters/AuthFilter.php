<?php

namespace App\Filters;

use App\Libraries\AuthContext;
use App\Libraries\JwtHelper;
use App\Models\UserModel;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class AuthFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        if (strtoupper($request->getMethod()) === 'OPTIONS') {
            return null;
        }

        $authHeader = $request->getHeaderLine('Authorization');
        if (! preg_match('/^Bearer\s+(\S+)$/i', trim($authHeader), $matches)) {
            return service('response')
                ->setStatusCode(401)
                ->setJSON(['message' => 'Authentication required. Please log in.']);
        }

        $payload = JwtHelper::decode($matches[1]);
        if ($payload === null || empty($payload['sub'])) {
            return service('response')
                ->setStatusCode(401)
                ->setJSON(['message' => 'Invalid or expired session token. Please log in again.']);
        }

        $userModel = new UserModel();
        $user      = $userModel
            ->select('id, name, email, role, is_active, created_at, updated_at')
            ->find((int) $payload['sub']);

        if (! $user) {
            return service('response')
                ->setStatusCode(401)
                ->setJSON(['message' => 'Account not found. Please log in again.']);
        }

        if ((int) $user['is_active'] !== 1) {
            return service('response')
                ->setStatusCode(403)
                ->setJSON(['message' => 'Your account has been deactivated. Contact an administrator.']);
        }

        $user['id']        = (int) $user['id'];
        $user['is_active'] = (int) $user['is_active'];

        AuthContext::setUser($user);

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        return $response;
    }
}
